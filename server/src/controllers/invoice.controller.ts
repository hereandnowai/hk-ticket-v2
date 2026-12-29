import { Request, Response } from 'express';
import prisma from '../prisma';
import { AuthRequest } from '../middlewares/auth.middleware';
import { sendPush, notifyAdmins } from '../services/notification.service';

const UPI_ID = process.env.UPI_ID || 'hnhk@upi';

export const createInvoice = async (req: AuthRequest, res: Response) => {
  const { id: ticketId } = req.params;
  const { amount } = req.body;

  if (!amount || amount <= 0) {
    return res.status(400).json({ message: 'Valid amount is required' });
  }

  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { invoice: true }
    });

    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (ticket.invoice) {
      return res.status(400).json({ message: 'Invoice already exists for this ticket' });
    }

    const invoice = await prisma.invoice.create({
      data: {
        ticketId,
        amount,
        status: 'ISSUED',
        issuedAt: new Date(),
      }
    });

    res.status(201).json(invoice);

    // Notify Client
    sendPush(
      ticket.createdById,
      'Invoice Generated',
      `An invoice of ₹${amount} has been generated for your request: "${ticket.title}".`,
      ticketId
    );
  } catch (error: any) {
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

export const markInvoicePaid = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { ticket: { select: { title: true, createdById: true } } }
    });

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const updatedInvoice = await prisma.invoice.update({
      where: { id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
      }
    });

    res.status(200).json(updatedInvoice);

    // Notify Client
    sendPush(
      invoice.ticket.createdById,
      'Payment Confirmed',
      `We have received your payment for ticket: "${invoice.ticket.title}". Thank you!`,
      invoice.ticketId
    );
    // Notify Admin
    notifyAdmins(
      'Payment Received',
      `Payment of ₹${invoice.amount} confirmed for ticket "${invoice.ticket.title}".`,
      invoice.ticketId
    );
  } catch (error: any) {
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

export const getUPIString = (upiId: string, name: string, amount: number, ticketId: string) => {
  const cleanName = encodeURIComponent(name);
  return `upi://pay?pa=${upiId}&pn=${cleanName}&am=${amount}&cu=INR&tn=Ticket-${ticketId}`;
};

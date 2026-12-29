import { Response } from 'express';
import prisma from '../prisma';
import { AuthRequest } from '../middlewares/auth.middleware';
import { createTicketSchema, assignTicketSchema, updateTicketStatusSchema } from '../schemas/ticket.schema';
import { sendPush, notifyAdmins } from '../services/notification.service';

// CLIENT: Create ticket
export const createTicket = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createTicketSchema.parse(req.body);
    const { title, description, estimatedCost, estimateDisclaimerAccepted } = validatedData;
    const userId = req.user!.userId;

    const ticket = await prisma.ticket.create({
      data: {
        title,
        description,
        createdById: userId,
        status: 'NEW',
        estimatedCost,
        estimateDisclaimerAccepted,
      },
      include: {
        createdBy: { select: { name: true, email: true } }
      }
    });

    await prisma.ticketStatusLog.create({
      data: {
        ticketId: ticket.id,
        status: 'NEW',
        changedById: userId,
        note: 'Ticket created',
      },
    });

    res.status(201).json(ticket);

    // Notify Admins
    notifyAdmins(
      'New Ticket Created',
      `A new ticket "${title}" has been raised by ${ticket.createdBy.name}.`,
      ticket.id
    );
  } catch (error: any) {
    if (error.name === 'ZodError') return res.status(400).json({ errors: error.errors });
    res.status(500).json({ message: 'Error creating ticket', error: error.message });
  }
};

// GET tickets (Filtered by role)
export const getTickets = async (req: AuthRequest, res: Response) => {
  try {
    const { userId, role } = req.user!;
    let tickets;

    if (role === 'ADMIN') {
      tickets = await prisma.ticket.findMany({
        include: {
          createdBy: { select: { name: true } },
          assignedTo: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
    } else if (role === 'ENGINEER') {
      tickets = await prisma.ticket.findMany({
        where: { assignedEngineerId: userId as string },
        include: { createdBy: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      });
    } else {
      tickets = await prisma.ticket.findMany({
        where: { createdById: userId as string },
        include: { assignedTo: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      });
    }

    res.status(200).json(tickets);
  } catch (error: any) {
    res.status(500).json({ message: 'Error fetching tickets', error: error.message });
  }
};

// ADMIN: Assign engineer
export const assignEngineer = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { assignEngineerId } = assignTicketSchema.parse(req.body);
    const adminId = req.user?.userId as string;

    const ticket = await prisma.ticket.update({
      where: { id },
      data: {
        assignedEngineerId: assignEngineerId,
        status: 'ASSIGNED',
      },
    });

    await prisma.ticketStatusLog.create({
      data: {
        ticketId: id,
        status: 'ASSIGNED',
        changedById: adminId,
        note: `Assigned to engineer: ${assignEngineerId}`,
      },
    });

    res.status(200).json(ticket);
  } catch (error: any) {
    if (error.name === 'ZodError') return res.status(400).json({ errors: error.errors });
    res.status(500).json({ message: 'Error assigning engineer', error: error.message });
  }
};

// UPDATE ticket status (ENGINEER only as per requirement)
export const updateTicketStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status, note } = updateTicketStatusSchema.parse(req.body);
    const userId = req.user?.userId as string;

    const ticket = await prisma.ticket.findUnique({ where: { id } });

    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (ticket.assignedEngineerId !== userId) {
      return res.status(403).json({ message: 'Only the assigned engineer can update status' });
    }

    // Role check is also in middleware, but transition logic is here
    const validTransitions: Record<string, string[]> = {
      'ASSIGNED': ['IN_PROGRESS'],
      'IN_PROGRESS': ['RESOLVED'],
      'RESOLVED': ['CLOSED'],
    };

    const currentStatus = ticket.status;
    const nextStatuses = validTransitions[currentStatus] || [];

    if (!nextStatuses.includes(status as any)) {
      return res.status(400).json({ 
        message: `Invalid transition from ${currentStatus} to ${status}. Allowed: ${nextStatuses.join(', ')}` 
      });
    }

    const updatedTicket = await prisma.ticket.update({
      where: { id },
      data: { status },
      include: { createdBy: { select: { id: true } } }
    });

    res.status(200).json(updatedTicket);

    // Notify Client + Admins
    sendPush(
      updatedTicket.createdById,
      'Ticket Status Updated',
      `Your ticket "${updatedTicket.title}" is now ${status}.`,
      id
    );
    notifyAdmins(
      'Ticket Progress',
      `Ticket "${updatedTicket.title}" status changed to ${status}.`,
      id
    );
  } catch (error: any) {
    if (error.name === 'ZodError') return res.status(400).json({ errors: error.errors });
    res.status(500).json({ message: 'Error updating status', error: error.message });
  }
};

export const getTicketById = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
        statusLogs: {
          include: { changedBy: { select: { name: true } } },
          orderBy: { createdAt: 'desc' }
        },
        invoice: true,
      }
    });

    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    
    // Auth check
    if (req.user?.role === 'CLIENT' && ticket.createdById !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (req.user?.role === 'ENGINEER' && ticket.assignedEngineerId !== req.user.userId) {
       return res.status(403).json({ message: 'Access denied' });
    }

    res.status(200).json(ticket);
  } catch (error: any) {
    res.status(500).json({ message: 'Error fetching ticket', error: error.message });
  }
};

export const acceptTicket = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.userId;

  try {
    const ticket = await prisma.ticket.findUnique({ where: { id } });

    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (ticket.assignedEngineerId !== userId) {
      return res.status(403).json({ message: 'Not authorized: You are not assigned to this ticket' });
    }

    if (ticket.status !== 'ASSIGNED') {
      return res.status(400).json({ message: 'Only assigned tickets can be accepted' });
    }

    const updatedTicket = await prisma.ticket.update({
      where: { id },
      data: { status: 'IN_PROGRESS' },
    });

    // Create log
    await prisma.ticketStatusLog.create({
      data: {
        ticketId: id,
        status: 'IN_PROGRESS',
        changedById: userId,
        note: 'Ticket accepted by engineer',
      },
    });

    res.status(200).json(updatedTicket);

    // Notify Client + Admin
    sendPush(
      updatedTicket.createdById,
      'Service Started',
      `The engineer has accepted your request and started working on "${updatedTicket.title}".`,
      id
    );
    notifyAdmins(
      'Ticket Accepted',
      `Engineer has accepted ticket "${updatedTicket.title}".`,
      id
    );
  } catch (error: any) {
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

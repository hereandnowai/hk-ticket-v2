import { z } from 'zod';
import { TicketStatus } from '@prisma/client';

export const createTicketSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(5),
  estimatedCost: z.number().optional(),
  estimateDisclaimerAccepted: z.boolean().default(false),
});

export const assignTicketSchema = z.object({
  assignEngineerId: z.string().uuid(),
});

export const updateTicketStatusSchema = z.object({
  status: z.nativeEnum(TicketStatus),
  note: z.string().optional(),
});

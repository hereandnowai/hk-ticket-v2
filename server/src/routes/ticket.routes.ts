import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../middlewares/auth.middleware';
import {
  createTicket,
  getTickets,
  assignEngineer,
  getTicketById,
  updateTicketStatus,
  acceptTicket
} from '../controllers/ticket.controller';
import { Role } from '@prisma/client';

const router = Router();

// All routes require authentication
router.use(authenticateToken as any);

// CLIENT: Create
router.post('/', authorizeRoles(Role.CLIENT) as any, createTicket as any);

// ALL: List
router.get('/', getTickets as any);

// ALL: Details
router.get('/:id', getTicketById as any);

// ADMIN: Assign
router.put('/:id/assign', authorizeRoles(Role.ADMIN), assignEngineer);

// ENGINEER: Update Status
router.put('/:id/status', authorizeRoles(Role.ADMIN, Role.ENGINEER), updateTicketStatus);

// ENGINEER: Accept Ticket
router.put('/:id/accept', authorizeRoles(Role.ENGINEER), acceptTicket);

export default router;

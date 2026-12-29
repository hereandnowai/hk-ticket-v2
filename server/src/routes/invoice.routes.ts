import { Router } from 'express';
import { createInvoice, markInvoicePaid } from '../controllers/invoice.controller';
import { authenticateToken, authorizeRoles } from '../middlewares/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticateToken);

// Only ADMIN can create invoices or mark them as paid in this MVP
router.post('/tickets/:id/invoice', authorizeRoles(Role.ADMIN), createInvoice);
router.put('/:id/mark-paid', authorizeRoles(Role.ADMIN), markInvoicePaid);

export default router;

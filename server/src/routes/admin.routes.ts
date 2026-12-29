import { Router } from 'express';
import { adminCreateUser, adminListUsers } from '../controllers/admin.controller';
import { authenticateToken, authorizeRoles } from '../middlewares/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

// Only ADMIN can access these routes
router.use(authenticateToken);
router.use(authorizeRoles(Role.ADMIN));

router.post('/users', adminCreateUser);
router.get('/users', adminListUsers);

export default router;

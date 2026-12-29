import { Router } from 'express';
import { register, login, getEngineers } from '../controllers/auth.controller';
import { authenticateToken, authorizeRoles } from '../middlewares/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/engineers', authenticateToken as any, authorizeRoles(Role.ADMIN) as any, getEngineers as any);

export default router;

import { Router } from 'express';
import prisma from '../prisma';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

router.post('/register-token', authenticateToken, async (req: any, res: any) => {
  const { token } = req.body;
  const userId = req.user.userId;

  if (!token) {
    return res.status(400).json({ message: 'Token is required' });
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { fcmToken: token },
    });
    res.status(200).json({ message: 'Device token registered successfully' });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to register token', error: error.message });
  }
});

export default router;

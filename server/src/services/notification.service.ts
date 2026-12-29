import prisma from '../prisma';
import axios from 'axios';

const FCM_SERVER_KEY = process.env.FCM_SERVER_KEY;

export const sendPush = async (userId: string, title: string, message: string, ticketId?: string) => {
  // 1. Store in DB
  await prisma.notification.create({
    data: {
      userId,
      title,
      message,
      ticketId,
    },
  });

  // 2. Clear to send push if FCM token exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { fcmToken: true },
  });

  if (user?.fcmToken && FCM_SERVER_KEY) {
    try {
      await axios.post(
        'https://fcm.googleapis.com/fcm/send',
        {
          to: user.fcmToken,
          notification: {
            title,
            body: message,
            sound: 'default',
          },
          data: {
            ticketId,
          },
        },
        {
          headers: {
            'Authorization': `key=${FCM_SERVER_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );
      console.log(`Push sent to user ${userId}`);
    } catch (error: any) {
      console.error(`Failed to send push to user ${userId}:`, error.message);
    }
  } else {
    console.log(`Notification stored for user ${userId} (No push token or key)`);
  }
};

export const notifyAdmins = async (title: string, message: string, ticketId?: string) => {
  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: { id: true },
  });

  for (const admin of admins) {
    await sendPush(admin.id, title, message, ticketId);
  }
};

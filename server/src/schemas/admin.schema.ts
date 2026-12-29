import { z } from 'zod';
import { Role } from '@prisma/client';

export const adminCreateUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  role: z.nativeEnum(Role),
  phone: z.string().optional(),
});

import { z } from 'zod';

const name = z.string().trim().min(2).max(60);
const email = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim().toLowerCase() : value),
  z.email(),
);

export const registerSchema = z.object({
  name,
  email,
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1),
});

export const updateProfileSchema = z
  .object({
    name: name.optional(),
    bio: z.string().trim().max(300).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update',
  });

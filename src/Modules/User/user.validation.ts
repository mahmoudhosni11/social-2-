import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format');

export const updateProfileSchema = {
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters').optional(),
    phone: z.string().optional(),
    bio: z.string().max(250, 'Bio cannot exceed 250 characters').optional(),
    DOB: z.coerce.date().optional(),
    isPublic: z.boolean().optional(),
  }),
};

export const updatePasswordSchema = {
  body: z.object({
    oldPassword: z.string().min(1, 'Old password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
  }),
};

export const updatePrivacySchema = {
  body: z.object({
    isPublic: z.boolean({ required_error: 'isPublic is required' }),
  }),
};

export const targetUserParamSchema = {
  params: z.object({
    targetId: objectIdSchema,
  }),
};

export const searchUserQuerySchema = {
  query: z.object({
    q: z.string().min(1, 'Search query is required'),
  }),
};

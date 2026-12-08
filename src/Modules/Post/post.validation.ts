import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const createPostSchema = {
  body: z.object({
    content: z.string().min(1, 'Post content is required').max(2000),
    privacy: z.enum(['public', 'private', 'only me']).optional(),
    media: z.array(z.string()).optional(),
    allowComments: z.boolean().optional(),
    tags: z.array(objectIdSchema).optional(),
  }),
};

export const updatePostSchema = {
  params: z.object({
    postId: objectIdSchema,
  }),
  body: z.object({
    content: z.string().min(1, 'Post content cannot be empty').max(2000).optional(),
    privacy: z.enum(['public', 'private', 'only me']).optional(),
    media: z.array(z.string()).optional(),
    allowComments: z.boolean().optional(),
    tags: z.array(objectIdSchema).optional(),
  }),
};

export const postIdParamSchema = {
  params: z.object({
    postId: objectIdSchema,
  }),
};

export const userIdParamSchema = {
  params: z.object({
    userId: objectIdSchema,
  }),
};

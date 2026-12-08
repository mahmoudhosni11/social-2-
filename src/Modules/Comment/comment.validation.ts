import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const createCommentSchema = {
  params: z.object({
    postId: objectIdSchema,
  }),
  body: z.object({
    content: z.string().min(1, 'Comment content is required').max(1000),
    attachments: z.array(z.string()).optional(),
  }),
};

export const replyCommentSchema = {
  params: z.object({
    commentId: objectIdSchema,
  }),
  body: z.object({
    content: z.string().min(1, 'Reply content is required').max(1000),
    attachments: z.array(z.string()).optional(),
  }),
};

export const postCommentsParamSchema = {
  params: z.object({
    postId: objectIdSchema,
  }),
};

export const commentIdParamSchema = {
  params: z.object({
    commentId: objectIdSchema,
  }),
};

export const updateCommentSchema = {
  params: z.object({
    commentId: objectIdSchema,
  }),
  body: z.object({
    content: z.string().min(1, 'Comment content cannot be empty').max(1000),
  }),
};

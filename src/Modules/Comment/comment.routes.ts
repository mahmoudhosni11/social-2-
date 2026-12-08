import { Router } from 'express';
import { commentController } from './comment.controller';
import { authenticate } from '../../Middleware/auth.middleware';
import { validate } from '../../Middleware/validation.middleware';
import {
  createCommentSchema,
  replyCommentSchema,
  postCommentsParamSchema,
  commentIdParamSchema,
  updateCommentSchema,
} from './comment.validation';

const router = Router({ mergeParams: true });

router.post('/', authenticate, validate(createCommentSchema), commentController.createComment);
router.get('/', authenticate, validate(postCommentsParamSchema), commentController.getPostComments);

router.post('/post/:postId', authenticate, validate(createCommentSchema), commentController.createComment);
router.get('/post/:postId', authenticate, validate(postCommentsParamSchema), commentController.getPostComments);
router.post('/:commentId/reply', authenticate, validate(replyCommentSchema), commentController.replyOnComment);
router.get('/:commentId', authenticate, validate(commentIdParamSchema), commentController.getSingleComment);
router.patch('/:commentId', authenticate, validate(updateCommentSchema), commentController.updateComment);
router.delete('/:commentId', authenticate, validate(commentIdParamSchema), commentController.deleteComment);

export default router;

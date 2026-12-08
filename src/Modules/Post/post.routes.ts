import { Router } from 'express';
import { postController } from './post.controller';
import { authenticate } from '../../Middleware/auth.middleware';
import { validate } from '../../Middleware/validation.middleware';
import {
  createPostSchema,
  updatePostSchema,
  postIdParamSchema,
  userIdParamSchema,
} from './post.validation';
import commentRoutes from '../Comment/comment.routes';

const router = Router();

router.use('/:postId/comments', commentRoutes);

router.post('/', authenticate, validate(createPostSchema), postController.createPost);
router.get('/', authenticate, postController.getMyPosts);
router.get('/feed', authenticate, postController.getAllPosts);
router.get('/user/:userId', authenticate, validate(userIdParamSchema), postController.getUserPosts);
router.get('/:postId', authenticate, validate(postIdParamSchema), postController.getSinglePost);
router.patch('/:postId', authenticate, validate(updatePostSchema), postController.updatePost);
router.delete('/:postId', authenticate, validate(postIdParamSchema), postController.deletePost);

export default router;

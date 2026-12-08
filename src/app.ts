import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import authRoutes from './Modules/Auth/auth.routes';
import userRoutes from './Modules/User/user.routes';
import postRoutes from './Modules/Post/post.routes';
import commentRoutes from './Modules/Comment/comment.routes';
import { globalErrorHandler } from './Middleware/error.middleware';
import { NotFoundException } from './Utils/Errors/exceptions';

export const createApp = (): Application => {
  const app: Application = express();

  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use('/uploads', express.static('uploads'));

  app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: 'Server is up',
    });
  });

  app.use('/auth', authRoutes);
  app.use('/user', userRoutes);
  app.use('/posts', postRoutes);
  app.use('/comments', commentRoutes);

  app.use('*', (req: Request, res: Response, next: NextFunction) => {
    next(new NotFoundException(`Route ${req.method} ${req.originalUrl} not found`));
  });

  app.use(globalErrorHandler);

  return app;
};

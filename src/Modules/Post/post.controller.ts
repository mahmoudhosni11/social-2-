import { Request, Response } from 'express';
import { postService } from './post.service';
import { asyncHandler } from '../../Utils/asyncHandler';
import { sendSuccessResponse } from '../../Utils/response';

export class PostController {
  createPost = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const post = await postService.createPost(userId, req.body);
    return sendSuccessResponse(res, 'Post created successfully', post, 201);
  });

  getMyPosts = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const posts = await postService.getMyPosts(userId);
    return sendSuccessResponse(res, 'Posts retrieved successfully', posts, 200);
  });

  getAllPosts = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const posts = await postService.getAllPosts(userId);
    return sendSuccessResponse(res, 'Feed posts retrieved successfully', posts, 200);
  });

  getUserPosts = asyncHandler(async (req: Request, res: Response) => {
    const viewerId = req.user!.userId;
    const targetUserId = req.params.userId as string;
    const posts = await postService.getUserPosts(viewerId, targetUserId);
    return sendSuccessResponse(res, 'User posts retrieved successfully', posts, 200);
  });

  getSinglePost = asyncHandler(async (req: Request, res: Response) => {
    const viewerId = req.user!.userId;
    const postId = req.params.postId as string;
    const post = await postService.getSinglePost(viewerId, postId);
    return sendSuccessResponse(res, 'Post retrieved successfully', post, 200);
  });

  updatePost = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const postId = req.params.postId as string;
    const updated = await postService.updatePost(userId, postId, req.body);
    return sendSuccessResponse(res, 'Post updated successfully', updated, 200);
  });

  deletePost = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const postId = req.params.postId as string;
    const result = await postService.deletePost(userId, postId);
    return sendSuccessResponse(res, result.message, null, 200);
  });
}

export const postController = new PostController();

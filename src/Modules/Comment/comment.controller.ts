import { Request, Response } from 'express';
import { commentService } from './comment.service';
import { asyncHandler } from '../../Utils/asyncHandler';
import { sendSuccessResponse } from '../../Utils/response';

export class CommentController {
  createComment = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const postId = req.params.postId as string;
    const comment = await commentService.createComment(userId, postId, req.body);
    return sendSuccessResponse(res, 'Comment added successfully', comment, 201);
  });

  replyOnComment = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const commentId = req.params.commentId as string;
    const reply = await commentService.replyOnComment(userId, commentId, req.body);
    return sendSuccessResponse(res, 'Reply added successfully', reply, 201);
  });

  getPostComments = asyncHandler(async (req: Request, res: Response) => {
    const postId = req.params.postId as string;
    const comments = await commentService.getPostComments(postId);
    return sendSuccessResponse(res, 'Comments retrieved successfully', comments, 200);
  });

  getSingleComment = asyncHandler(async (req: Request, res: Response) => {
    const commentId = req.params.commentId as string;
    const comment = await commentService.getSingleComment(commentId);
    return sendSuccessResponse(res, 'Comment retrieved successfully', comment, 200);
  });

  updateComment = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const commentId = req.params.commentId as string;
    const updated = await commentService.updateComment(userId, commentId, req.body.content);
    return sendSuccessResponse(res, 'Comment updated successfully', updated, 200);
  });

  deleteComment = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const commentId = req.params.commentId as string;
    const result = await commentService.deleteComment(userId, commentId);
    return sendSuccessResponse(res, result.message, null, 200);
  });
}

export const commentController = new CommentController();

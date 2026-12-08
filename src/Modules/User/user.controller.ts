import { Request, Response } from 'express';
import { userService } from './user.service';
import { asyncHandler } from '../../Utils/asyncHandler';
import { sendSuccessResponse } from '../../Utils/response';

export class UserController {
  getMyProfile = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const profile = await userService.getMyProfile(userId);
    return sendSuccessResponse(res, 'User profile retrieved successfully', profile, 200);
  });

  getUserProfile = asyncHandler(async (req: Request, res: Response) => {
    const currentUserId = req.user!.userId;
    const targetId = req.params.targetId as string;
    const profile = await userService.getUserProfile(currentUserId, targetId);
    return sendSuccessResponse(res, 'Profile details retrieved', profile, 200);
  });

  updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const updated = await userService.updateProfile(userId, req.body);
    return sendSuccessResponse(res, 'Profile updated successfully', updated, 200);
  });

  updatePassword = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { oldPassword, newPassword } = req.body;
    const result = await userService.updatePassword(userId, oldPassword, newPassword);
    return sendSuccessResponse(res, result.message, null, 200);
  });

  updatePrivacy = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { isPublic } = req.body;
    const result = await userService.updatePrivacy(userId, isPublic);
    return sendSuccessResponse(res, result.message, result, 200);
  });

  follow = asyncHandler(async (req: Request, res: Response) => {
    const currentUserId = req.user!.userId;
    const targetId = req.params.targetId as string;
    const result = await userService.follow(currentUserId, targetId);
    return sendSuccessResponse(res, result.message, null, 200);
  });

  unfollow = asyncHandler(async (req: Request, res: Response) => {
    const currentUserId = req.user!.userId;
    const targetId = req.params.targetId as string;
    const result = await userService.unfollow(currentUserId, targetId);
    return sendSuccessResponse(res, result.message, null, 200);
  });

  search = asyncHandler(async (req: Request, res: Response) => {
    const currentUserId = req.user!.userId;
    const query = req.query.q as string;
    const results = await userService.searchUsers(currentUserId, query);
    return sendSuccessResponse(res, 'Search completed', results, 200);
  });

  getSuggestions = asyncHandler(async (req: Request, res: Response) => {
    const currentUserId = req.user!.userId;
    const suggestions = await userService.getSuggestions(currentUserId);
    return sendSuccessResponse(res, 'User suggestions retrieved', suggestions, 200);
  });

  uploadProfilePic = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const result = await userService.uploadProfilePicture(userId, req.file);
    return sendSuccessResponse(res, result.message, result, 200);
  });

  uploadCoverPics = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const files = req.files as Express.Multer.File[];
    const result = await userService.uploadCoverPictures(userId, files);
    return sendSuccessResponse(res, result.message, result, 200);
  });

  deleteProfilePic = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const result = await userService.deleteProfilePicture(userId);
    return sendSuccessResponse(res, result.message, null, 200);
  });

  deactivateAccount = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const result = await userService.deactivateAccount(userId, req.token);
    return sendSuccessResponse(res, result.message, null, 200);
  });

  deleteAccount = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const result = await userService.deleteAccount(userId, req.token);
    return sendSuccessResponse(res, result.message, null, 200);
  });
}

export const userController = new UserController();

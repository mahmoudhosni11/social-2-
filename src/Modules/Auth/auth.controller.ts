import { Request, Response } from 'express';
import { authService } from './auth.service';
import { asyncHandler } from '../../Utils/asyncHandler';
import { sendSuccessResponse } from '../../Utils/response';

export class AuthController {
  register = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    return sendSuccessResponse(res, result.message, result, 201);
  });

  confirmEmail = asyncHandler(async (req: Request, res: Response) => {
    const { email, otp } = req.body;
    const result = await authService.confirmEmail(email, otp);
    return sendSuccessResponse(res, result.message, null, 200);
  });

  resendConfirmEmail = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;
    const result = await authService.resendConfirmEmail(email);
    return sendSuccessResponse(res, result.message, null, 200);
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    return sendSuccessResponse(res, result.message, result, 200);
  });

  refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;
    const result = await authService.refreshToken(refreshToken);
    return sendSuccessResponse(res, result.message, result, 200);
  });

  logout = asyncHandler(async (req: Request, res: Response) => {
    const accessToken = req.token;
    const refreshToken = req.body.refreshToken;
    const result = await authService.logout(accessToken, refreshToken);
    return sendSuccessResponse(res, result.message, null, 200);
  });

  forgotPassword = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;
    const result = await authService.forgotPassword(email);
    return sendSuccessResponse(res, result.message, null, 200);
  });

  resetPassword = asyncHandler(async (req: Request, res: Response) => {
    const { email, otp, newPassword } = req.body;
    const result = await authService.resetPassword(email, otp, newPassword);
    return sendSuccessResponse(res, result.message, null, 200);
  });

  googleAuth = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.googleAuth(req.body);
    return sendSuccessResponse(res, result.message, result, 200);
  });

  activateAccount = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;
    const result = await authService.activateAccount(email, password);
    return sendSuccessResponse(res, result.message, null, 200);
  });
}

export const authController = new AuthController();

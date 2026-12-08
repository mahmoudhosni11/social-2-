import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, ITokenPayload } from '../Utils/token';
import { UnauthorizedException } from '../Utils/Errors/exceptions';
import { userRepository } from '../DB/Repositories/user.repository';
import { redisService } from '../Utils/redis.service';

declare global {
  namespace Express {
    interface Request {
      user?: ITokenPayload;
      token?: string;
    }
  }
}

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Bearer token is required');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new UnauthorizedException('Invalid authorization header');
    }

    const isRevoked = await redisService.get(`blacklist:${token}`);
    if (isRevoked) {
      throw new UnauthorizedException('Token revoked, please login again');
    }

    const decoded = verifyAccessToken(token);

    const user = await userRepository.findById(decoded.userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (!user.isConfirmed) {
      throw new UnauthorizedException('Please confirm your email first');
    }

    if (user.isDeactivated) {
      throw new UnauthorizedException('Account is deactivated, reactivate to continue');
    }

    req.user = decoded;
    req.token = token;
    next();
  } catch (err) {
    next(err);
  }
};

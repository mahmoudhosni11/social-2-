import jwt from 'jsonwebtoken';
import { UnauthorizedException } from './Errors/exceptions';
import { env } from '../Config/env.config';

export interface ITokenPayload {
  userId: string;
  email: string;
  role: string;
  tokenType: 'ACCESS' | 'REFRESH';
}

export const generateTokens = (data: { userId: string; email: string; role: string }) => {
  const accessToken = jwt.sign(
    { ...data, tokenType: 'ACCESS' } as ITokenPayload,
    env.accessSecret,
    { expiresIn: env.accessExpiry as any }
  );

  const refreshToken = jwt.sign(
    { ...data, tokenType: 'REFRESH' } as ITokenPayload,
    env.refreshSecret,
    { expiresIn: env.refreshExpiry as any }
  );

  return { accessToken, refreshToken };
};

export const verifyAccessToken = (token: string): ITokenPayload => {
  try {
    const decoded = jwt.verify(token, env.accessSecret) as ITokenPayload;
    if (decoded.tokenType !== 'ACCESS') {
      throw new UnauthorizedException('Invalid token type: expected access token');
    }
    return decoded;
  } catch (err: any) {
    if (err instanceof UnauthorizedException) throw err;
    throw new UnauthorizedException(err.message || 'Invalid or expired access token');
  }
};

export const verifyRefreshToken = (token: string): ITokenPayload => {
  try {
    const decoded = jwt.verify(token, env.refreshSecret) as ITokenPayload;
    if (decoded.tokenType !== 'REFRESH') {
      throw new UnauthorizedException('Invalid token type: expected refresh token');
    }
    return decoded;
  } catch (err: any) {
    if (err instanceof UnauthorizedException) throw err;
    throw new UnauthorizedException(err.message || 'Invalid or expired refresh token');
  }
};

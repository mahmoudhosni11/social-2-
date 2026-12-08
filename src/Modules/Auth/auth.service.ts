import { OAuth2Client } from 'google-auth-library';
import { userRepository } from '../../DB/Repositories/user.repository';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '../../Utils/Errors/exceptions';
import { hashPassword, comparePassword, generateOTP, encrypt } from '../../Utils/security';
import { generateTokens, verifyRefreshToken } from '../../Utils/token';
import { sendVerificationEmail, sendPasswordResetEmail } from '../../Utils/email';
import { redisService } from '../../Utils/redis.service';
import { env } from '../../Config/env.config';

const googleClient = new OAuth2Client(env.googleClientId);

export class AuthService {
  private async verifyRedisOtp(
    prefix: 'confirm' | 'reset',
    email: string,
    otp: string,
    expiredMessage: string,
    invalidMessage: string
  ) {
    const otpKey = `${prefix}_otp:${email}`;
    const attemptsKey = `${prefix}_attempts:${email}`;

    const attempts = Number((await redisService.get(attemptsKey)) || '0');
    if (attempts >= 5) {
      await redisService.del(otpKey);
      await redisService.del(attemptsKey);
      throw new BadRequestException('Too many wrong attempts, request a new code');
    }

    const expectedOtp = await redisService.get(otpKey);
    if (!expectedOtp) {
      throw new BadRequestException(expiredMessage);
    }

    if (expectedOtp !== otp) {
      await redisService.set(attemptsKey, String(attempts + 1), 600);
      throw new BadRequestException(invalidMessage);
    }

    await redisService.del(otpKey);
    await redisService.del(attemptsKey);
  }

  async register(data: { name: string; email: string; password: string; phone?: string }) {
    const existing = await userRepository.findByEmail(data.email);
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const hashedPassword = await hashPassword(data.password);
    const encryptedPhone = data.phone ? encrypt(data.phone) : '';
    const otp = generateOTP(6);

    const user = await userRepository.create({
      name: data.name,
      email: data.email.toLowerCase().trim(),
      password: hashedPassword,
      phone: encryptedPhone,
      isConfirmed: false,
      provider: 'system',
    });

    await redisService.set(`confirm_otp:${user.email}`, otp, 600);
    await redisService.del(`confirm_attempts:${user.email}`);
    await sendVerificationEmail(user.email, otp);

    return {
      message: 'Registered successfully, check your email for verification code',
      userId: user._id,
      email: user.email,
    };
  }

  async confirmEmail(email: string, otp: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isConfirmed) {
      throw new BadRequestException('Email is already confirmed');
    }

    await this.verifyRedisOtp(
      'confirm',
      user.email,
      otp,
      'Verification code expired',
      'Invalid verification code'
    );

    user.isConfirmed = true;
    await user.save();

    return {
      message: 'Email confirmed successfully',
    };
  }

  async resendConfirmEmail(email: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isConfirmed) {
      throw new BadRequestException('Email is already confirmed');
    }

    const newOtp = generateOTP(6);
    await redisService.set(`confirm_otp:${user.email}`, newOtp, 600);
    await redisService.del(`confirm_attempts:${user.email}`);
    await sendVerificationEmail(user.email, newOtp);

    return {
      message: 'New verification code sent',
    };
  }

  async login(email: string, plainPassword: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isConfirmed) {
      throw new UnauthorizedException('Please confirm your email first');
    }

    if (user.isDeactivated) {
      throw new UnauthorizedException('Account is deactivated, please activate your account first');
    }

    if (!user.password) {
      throw new UnauthorizedException('Use Google sign-in for this account');
    }

    const isMatch = await comparePassword(plainPassword, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const { accessToken, refreshToken } = generateTokens({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return {
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async refreshToken(oldRefreshToken: string) {
    const decoded = verifyRefreshToken(oldRefreshToken);

    const isRevoked = await redisService.get(`blacklist:${oldRefreshToken}`);
    if (isRevoked) {
      throw new UnauthorizedException('Refresh token revoked, please login again');
    }

    const user = await userRepository.findById(decoded.userId);
    if (!user || !user.isConfirmed) {
      throw new UnauthorizedException('User account is not active');
    }

    await redisService.set(`blacklist:${oldRefreshToken}`, '1', 7 * 24 * 60 * 60);

    const { accessToken, refreshToken: newRefreshToken } = generateTokens({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return {
      message: 'Tokens refreshed',
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(accessToken?: string, refreshToken?: string) {
    if (accessToken) {
      await redisService.set(`blacklist:${accessToken}`, '1', 60 * 60);
    }

    if (refreshToken) {
      await redisService.set(`blacklist:${refreshToken}`, '1', 7 * 24 * 60 * 60);
    }

    return {
      message: 'Logged out successfully',
    };
  }

  async forgotPassword(email: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const otp = generateOTP(6);
    await redisService.set(`reset_otp:${user.email}`, otp, 600);
    await redisService.del(`reset_attempts:${user.email}`);
    await sendPasswordResetEmail(user.email, otp);

    return {
      message: 'Password reset OTP sent to your email',
    };
  }

  async resetPassword(email: string, otp: string, newPassword: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.verifyRedisOtp(
      'reset',
      user.email,
      otp,
      'OTP expired, please request a new one',
      'Invalid reset OTP'
    );

    user.password = await hashPassword(newPassword);
    await user.save();

    return {
      message: 'Password updated successfully',
    };
  }

  async googleAuth(data: { idToken?: string; name?: string; email?: string; googleId?: string }) {
    let email = data.email;
    let name = data.name;
    let googleId = data.googleId;

    if (data.idToken) {
      try {
        const ticket = await googleClient.verifyIdToken({
          idToken: data.idToken,
          audience: env.googleClientId || undefined,
        });
        const payload = ticket.getPayload();
        if (!payload?.email) {
          throw new UnauthorizedException('Invalid Google token payload');
        }
        email = payload.email;
        name = payload.name || email.split('@')[0];
        googleId = payload.sub;
      } catch (err: any) {
        if (err instanceof UnauthorizedException) throw err;
        throw new UnauthorizedException('Invalid Google idToken');
      }
    }

    if (!email || !name || !googleId) {
      throw new BadRequestException('Provide a valid idToken or Google user info');
    }

    let user = await userRepository.findByEmail(email);

    if (user) {
      if (!user.googleId) {
        user.googleId = googleId;
      }
      user.isConfirmed = true;
      await user.save();
    } else {
      user = await userRepository.create({
        name,
        email: email.toLowerCase().trim(),
        googleId,
        provider: 'google',
        isConfirmed: true,
      });
    }

    const { accessToken, refreshToken } = generateTokens({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return {
      message: 'Google sign-in successful',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async activateAccount(email: string, plainPassword: string) {
    const user = await userRepository.findByEmail(email);
    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await comparePassword(plainPassword, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isDeactivated) {
      throw new BadRequestException('Account is already active');
    }

    // السماح بإعادة التفعيل خلال 30 يوم من تاريخ التعطيل
    const maxDaysMs = 30 * 24 * 60 * 60 * 1000;
    if (user.deactivatedAt && Date.now() - user.deactivatedAt.getTime() > maxDaysMs) {
      throw new BadRequestException('Reactivation period (30 days) has expired');
    }

    user.isDeactivated = false;
    user.deactivatedAt = undefined;
    await user.save();

    return {
      message: 'Account reactivated successfully',
    };
  }
}

export const authService = new AuthService();

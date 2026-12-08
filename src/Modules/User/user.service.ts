import fs from 'fs';
import path from 'path';
import { userRepository } from '../../DB/Repositories/user.repository';
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '../../Utils/Errors/exceptions';
import { comparePassword, decrypt, encrypt } from '../../Utils/security';
import { redisService } from '../../Utils/redis.service';

export class UserService {
  async getMyProfile(userId: string) {
    const user = await userRepository.findById(
      userId,
      'name email phone bio DOB profilePic coverPictures isPublic followers following createdAt'
    );
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const result = user.toObject();
    if (result.phone) {
      result.phone = decrypt(result.phone);
    }
    return result;
  }

  async getUserProfile(currentUserId: string, targetId: string) {
    const target = await userRepository.findById(
      targetId,
      'name email phone bio DOB profilePic coverPictures isPublic followers following createdAt'
    );

    if (!target) {
      throw new NotFoundException('User not found');
    }

    const isOwner = currentUserId === targetId;
    const isFollower = target.followers.some((f) => f.toString() === currentUserId);

    // لو البروفايل خاص ومش متابعه، نخفي باقي البيانات
    if (!target.isPublic && !isOwner && !isFollower) {
      return {
        _id: target._id,
        name: target.name,
        profilePic: target.profilePic,
        isPublic: false,
        followersCount: target.followers.length,
        followingCount: target.following.length,
        isFollowing: false,
        message: 'This account is private',
      };
    }

    return {
      ...target.toObject(),
      isFollowing: isFollower,
    };
  }

  async updateProfile(
    userId: string,
    data: { name?: string; phone?: string; bio?: string; DOB?: Date; isPublic?: boolean }
  ) {
    const payload = { ...data };
    if (payload.phone) {
      payload.phone = encrypt(payload.phone);
    }

    const updated = await userRepository.findOneAndUpdate(
      { _id: userId },
      { $set: payload },
      { new: true, select: 'name email phone bio DOB isPublic updatedAt' }
    );

    if (!updated) {
      throw new NotFoundException('User not found');
    }

    return updated;
  }

  async updatePassword(userId: string, oldPassword: string, newPassword: string) {
    const user = await userRepository.findById(userId);
    if (!user || !user.password) {
      throw new NotFoundException('User not found');
    }

    const isMatch = await comparePassword(oldPassword, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Old password is incorrect');
    }

    user.password = newPassword;
    await user.save();

    return { message: 'Password updated successfully' };
  }

  async updatePrivacy(userId: string, isPublic: boolean) {
    const updated = await userRepository.findOneAndUpdate(
      { _id: userId },
      { $set: { isPublic } },
      { new: true, select: 'name isPublic updatedAt' }
    );

    if (!updated) {
      throw new NotFoundException('User not found');
    }

    return {
      message: `Profile is now ${isPublic ? 'Public' : 'Private'}`,
      isPublic: updated.isPublic,
    };
  }

  async follow(currentUserId: string, targetId: string) {
    if (currentUserId === targetId) {
      throw new BadRequestException('You cannot follow yourself');
    }

    const target = await userRepository.findById(targetId);
    if (!target) {
      throw new NotFoundException('User not found');
    }

    const exists = target.followers.some((f) => f.toString() === currentUserId);
    if (exists) {
      throw new BadRequestException('Already following this user');
    }

    await userRepository.follow(currentUserId, targetId);

    return {
      message: `Followed ${target.name}`,
    };
  }

  async unfollow(currentUserId: string, targetId: string) {
    if (currentUserId === targetId) {
      throw new BadRequestException('You cannot unfollow yourself');
    }

    const target = await userRepository.findById(targetId);
    if (!target) {
      throw new NotFoundException('User not found');
    }

    const exists = target.followers.some((f) => f.toString() === currentUserId);
    if (!exists) {
      throw new BadRequestException('You are not following this user');
    }

    await userRepository.unfollow(currentUserId, targetId);

    return {
      message: `Unfollowed ${target.name}`,
    };
  }

  async searchUsers(currentUserId: string, keyword: string) {
    return await userRepository.searchUsers(keyword, currentUserId);
  }

  async getSuggestions(currentUserId: string) {
    return await userRepository.getSuggestions(currentUserId);
  }

  private removeLocalFile(relativePath?: string) {
    if (!relativePath) return;
    const fullPath = path.join(process.cwd(), relativePath.replace(/^\//, ''));
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }

  async uploadProfilePicture(userId: string, file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.removeLocalFile(user.profilePic);

    user.profilePic = `/uploads/profiles/${file.filename}`;
    await user.save();

    return {
      message: 'Profile picture updated',
      profilePic: user.profilePic,
    };
  }

  async uploadCoverPictures(userId: string, files?: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Cover image files are required');
    }

    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const paths = files.map((f) => `/uploads/profiles/${f.filename}`);
    user.coverPictures.push(...paths);
    await user.save();

    return {
      message: 'Cover pictures uploaded',
      coverPictures: user.coverPictures,
    };
  }

  async deleteProfilePicture(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.removeLocalFile(user.profilePic);

    user.profilePic = '';
    await user.save();

    return {
      message: 'Profile picture deleted',
    };
  }

  async deactivateAccount(userId: string, accessToken?: string) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.isDeactivated = true;
    user.deactivatedAt = new Date();
    await user.save();

    if (accessToken) {
      await redisService.set(`blacklist:${accessToken}`, '1', 60 * 60);
    }

    return {
      message: 'Account deactivated. You can reactivate within 30 days.',
    };
  }

  async deleteAccount(userId: string, accessToken?: string) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await userRepository.deleteOne({ _id: userId as any });

    if (accessToken) {
      await redisService.set(`blacklist:${accessToken}`, '1', 60 * 60);
    }

    return {
      message: 'Account permanently deleted',
    };
  }
}

export const userService = new UserService();

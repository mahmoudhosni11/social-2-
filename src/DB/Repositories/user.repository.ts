import { BaseRepository } from './base.repository';
import { IUser, UserModel } from '../Models/user.model';

export class UserRepository extends BaseRepository<IUser> {
  constructor() {
    super(UserModel);
  }

  async findByEmail(email: string): Promise<IUser | null> {
    return await this.findOne({ email: email.toLowerCase().trim() });
  }

  async follow(userId: string, targetUserId: string): Promise<void> {
    await this.model.updateOne({ _id: userId }, { $addToSet: { following: targetUserId } });
    await this.model.updateOne({ _id: targetUserId }, { $addToSet: { followers: userId } });
  }

  async unfollow(userId: string, targetUserId: string): Promise<void> {
    await this.model.updateOne({ _id: userId }, { $pull: { following: targetUserId } });
    await this.model.updateOne({ _id: targetUserId }, { $pull: { followers: userId } });
  }

  async searchUsers(keyword: string, excludeUserId: string): Promise<IUser[]> {
    const regex = new RegExp(keyword, 'i');
    return await this.find(
      {
        _id: { $ne: excludeUserId },
        isConfirmed: true,
        $or: [{ name: regex }, { email: regex }],
      },
      'name email profilePic bio isPublic'
    );
  }

  async getSuggestions(userId: string, limit: number = 10): Promise<IUser[]> {
    const currentUser = await this.findById(userId);
    const following = currentUser?.following || [];

    return await this.find(
      {
        _id: { $nin: [...following, userId] },
        isConfirmed: true,
      },
      'name email profilePic bio isPublic',
      { limit }
    );
  }
}

export const userRepository = new UserRepository();

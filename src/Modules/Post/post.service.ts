import { postRepository } from '../../DB/Repositories/post.repository';
import { commentRepository } from '../../DB/Repositories/comment.repository';
import { userRepository } from '../../DB/Repositories/user.repository';
import { PostPrivacy } from '../../DB/Models/post.model';
import { ForbiddenException, NotFoundException } from '../../Utils/Errors/exceptions';
import { sendTagEmail } from '../../Utils/email';

const postPopulate = [
  { path: 'authorId', select: 'name email profilePic' },
  {
    path: 'comments',
    populate: { path: 'authorId', select: 'name email profilePic' },
  },
];

export class PostService {
  private async canViewPost(post: any, viewerId: string): Promise<boolean> {
    const authorId = post.authorId?._id ? post.authorId._id.toString() : post.authorId.toString();
    if (authorId === viewerId) return true;
    if (post.privacy === 'public') return true;
    if (post.privacy === 'only me') return false;

    const viewer = await userRepository.findById(viewerId);
    return Boolean(viewer?.following.some((id) => id.toString() === authorId));
  }

  async createPost(
    authorId: string,
    data: {
      content: string;
      privacy?: PostPrivacy;
      media?: string[];
      allowComments?: boolean;
      tags?: string[];
    }
  ) {
    const post = await postRepository.create({
      content: data.content,
      authorId: authorId as any,
      privacy: data.privacy || 'public',
      media: data.media || [],
      allowComments: data.allowComments ?? true,
      tags: (data.tags || []) as any,
    });

    if (data.tags && data.tags.length > 0) {
      const author = await userRepository.findById(authorId, 'name');
      const taggedUsers = await userRepository.find({ _id: { $in: data.tags } }, 'email');
      for (const u of taggedUsers) {
        await sendTagEmail(u.email, author?.name || 'Someone', post._id.toString());
      }
    }

    return post;
  }

  async getMyPosts(userId: string) {
    return await postRepository.find(
      { authorId: userId as any },
      undefined,
      { sort: { createdAt: -1 } },
      postPopulate
    );
  }

  async getAllPosts(viewerId: string) {
    const viewer = await userRepository.findById(viewerId);
    const followingIds = viewer?.following || [];

    return await postRepository.find(
      {
        $or: [
          { privacy: 'public' },
          { authorId: viewerId as any },
          { privacy: 'private', authorId: { $in: followingIds } },
        ],
      },
      undefined,
      { sort: { createdAt: -1 } },
      postPopulate
    );
  }

  async getUserPosts(viewerId: string, targetUserId: string) {
    const targetUser = await userRepository.findById(targetUserId);
    if (!targetUser) {
      throw new NotFoundException('User not found');
    }

    const isOwner = viewerId === targetUserId;
    const isFollower = targetUser.followers.some((f) => f.toString() === viewerId);

    const allowedPrivacy: PostPrivacy[] = ['public'];
    if (isFollower || isOwner) allowedPrivacy.push('private');
    if (isOwner) allowedPrivacy.push('only me');

    return await postRepository.find(
      { authorId: targetUserId as any, privacy: { $in: allowedPrivacy } },
      undefined,
      { sort: { createdAt: -1 } },
      postPopulate
    );
  }

  async getSinglePost(viewerId: string, postId: string) {
    const post = await postRepository.findById(postId, undefined, postPopulate);
    if (!post) {
      throw new NotFoundException('Post not found');
    }

    const allowed = await this.canViewPost(post, viewerId);
    if (!allowed) {
      throw new ForbiddenException('You do not have permission to view this post');
    }

    return post;
  }

  async updatePost(
    userId: string,
    postId: string,
    data: {
      content?: string;
      privacy?: PostPrivacy;
      media?: string[];
      allowComments?: boolean;
      tags?: string[];
    }
  ) {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new NotFoundException('Post not found');
    }

    if (post.authorId.toString() !== userId) {
      throw new ForbiddenException('Only post owner can update this post');
    }

    if (data.content !== undefined) post.content = data.content;
    if (data.privacy !== undefined) post.privacy = data.privacy;
    if (data.media !== undefined) post.media = data.media;
    if (data.allowComments !== undefined) post.allowComments = data.allowComments;
    if (data.tags !== undefined) post.tags = data.tags as any;

    await post.save();
    return post;
  }

  async deletePost(userId: string, postId: string) {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new NotFoundException('Post not found');
    }

    if (post.authorId.toString() !== userId) {
      throw new ForbiddenException('Only post owner can delete this post');
    }

    post.isDeleted = true;
    await post.save();

    await commentRepository.updateMany(
      { refId: post._id, onModel: 'Post' },
      { isDeleted: true }
    );

    return { message: 'Post deleted successfully' };
  }
}

export const postService = new PostService();

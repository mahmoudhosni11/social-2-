import { commentRepository } from '../../DB/Repositories/comment.repository';
import { postRepository } from '../../DB/Repositories/post.repository';
import { IComment } from '../../DB/Models/comment.model';
import { ForbiddenException, NotFoundException } from '../../Utils/Errors/exceptions';

export class CommentService {
  private async findPostOwnerId(comment: IComment): Promise<string | null> {
    let current: IComment | null = comment;
    while (current && current.onModel === 'Comment') {
      current = await commentRepository.findById(current.refId.toString());
    }
    if (!current) return null;
    const post = await postRepository.findById(current.refId.toString());
    return post ? post.authorId.toString() : null;
  }

  async createComment(
    authorId: string,
    postId: string,
    data: { content: string; attachments?: string[] }
  ) {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new NotFoundException('Post not found');
    }

    if (!post.allowComments) {
      throw new ForbiddenException('Comments are disabled for this post');
    }

    return await commentRepository.create({
      content: data.content,
      attachments: data.attachments || [],
      authorId: authorId as any,
      refId: post._id,
      onModel: 'Post',
    });
  }

  async replyOnComment(
    authorId: string,
    commentId: string,
    data: { content: string; attachments?: string[] }
  ) {
    const parentComment = await commentRepository.findById(commentId);
    if (!parentComment) {
      throw new NotFoundException('Comment not found');
    }

    return await commentRepository.create({
      content: data.content,
      attachments: data.attachments || [],
      authorId: authorId as any,
      refId: parentComment._id,
      onModel: 'Comment',
    });
  }

  async getPostComments(postId: string) {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new NotFoundException('Post not found');
    }

    return await commentRepository.find(
      { refId: post._id, onModel: 'Post' },
      undefined,
      { sort: { createdAt: -1 } },
      [
        { path: 'authorId', select: 'name email profilePic' },
        { path: 'replies', populate: { path: 'authorId', select: 'name email profilePic' } },
      ]
    );
  }

  async getSingleComment(commentId: string) {
    const comment = await commentRepository.findById(commentId, undefined, [
      { path: 'authorId', select: 'name email profilePic' },
      { path: 'replies', populate: { path: 'authorId', select: 'name email profilePic' } },
    ]);
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }
    return comment;
  }

  async updateComment(userId: string, commentId: string, content: string) {
    const comment = await commentRepository.findById(commentId);
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.authorId.toString() !== userId) {
      throw new ForbiddenException('Only comment owner can update this comment');
    }

    comment.content = content;
    await comment.save();
    return comment;
  }

  async deleteComment(userId: string, commentId: string) {
    const comment = await commentRepository.findById(commentId);
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    const postOwnerId = await this.findPostOwnerId(comment);
    const isCommentOwner = comment.authorId.toString() === userId;
    const isPostOwner = postOwnerId === userId;

    if (!isCommentOwner && !isPostOwner) {
      throw new ForbiddenException('Only comment owner or post owner can delete this comment');
    }

    comment.isDeleted = true;
    await comment.save();

    await commentRepository.updateMany(
      { refId: comment._id, onModel: 'Comment' },
      { isDeleted: true }
    );

    return { message: 'Comment deleted successfully' };
  }
}

export const commentService = new CommentService();

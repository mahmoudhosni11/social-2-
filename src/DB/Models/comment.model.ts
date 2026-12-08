import mongoose, { Schema, Document, Types, Query } from 'mongoose';

export type CommentTargetModel = 'Post' | 'Comment';

export interface IComment extends Document {
  _id: Types.ObjectId;
  content: string;
  attachments: string[];
  authorId: Types.ObjectId;
  refId: Types.ObjectId;
  onModel: CommentTargetModel;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    content: {
      type: String,
      required: true,
      trim: true,
    },
    attachments: {
      type: [String],
      default: [],
    },
    authorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    refId: {
      type: Schema.Types.ObjectId,
      required: true,
      refPath: 'onModel',
    },
    onModel: {
      type: String,
      required: true,
      enum: ['Post', 'Comment'],
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// جلب الردود على الكومنت تلقائيا لو اتعمل populate
commentSchema.virtual('replies', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'refId',
  match: { onModel: 'Comment', isDeleted: { $ne: true } },
});

commentSchema.pre(/^find/, function (this: Query<any, IComment>, next) {
  const filter = this.getFilter();
  if (filter.isDeleted === undefined) {
    this.where({ isDeleted: { $ne: true } });
  }
  next();
});

export const CommentModel = mongoose.model<IComment>('Comment', commentSchema);

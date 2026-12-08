import mongoose, { Schema, Document, Types, Query } from 'mongoose';

export type PostPrivacy = 'public' | 'private' | 'only me';

export interface IPost extends Document {
  _id: Types.ObjectId;
  content: string;
  authorId: Types.ObjectId;
  privacy: PostPrivacy;
  media: string[];
  allowComments: boolean;
  tags: Types.ObjectId[];
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const postSchema = new Schema<IPost>(
  {
    content: {
      type: String,
      required: true,
      trim: true,
    },
    authorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    privacy: {
      type: String,
      enum: ['public', 'private', 'only me'],
      default: 'public',
    },
    media: {
      type: [String],
      default: [],
    },
    allowComments: {
      type: Boolean,
      default: true,
    },
    tags: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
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

// ربط الكومنتات بالبوست عبر virtual populate
postSchema.virtual('comments', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'refId',
  match: { onModel: 'Post', isDeleted: { $ne: true } },
});

postSchema.pre(/^find/, function (this: Query<any, IPost>, next) {
  const filter = this.getFilter();
  if (filter.isDeleted === undefined) {
    this.where({ isDeleted: { $ne: true } });
  }
  next();
});

export const PostModel = mongoose.model<IPost>('Post', postSchema);

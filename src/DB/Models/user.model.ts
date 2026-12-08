import mongoose, { Schema, Document, Types, Query } from 'mongoose';
import { hashPassword } from '../../Utils/security';

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password?: string;
  phone?: string;
  bio?: string;
  DOB?: Date;
  profilePic?: string;
  coverPictures: string[];
  role: 'user' | 'admin';
  isConfirmed: boolean;
  isDeactivated: boolean;
  deactivatedAt?: Date;
  isDeleted: boolean;
  isPublic: boolean;
  followers: Types.ObjectId[];
  following: Types.ObjectId[];
  provider: 'system' | 'google';
  googleId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: function (this: IUser) {
        return this.provider === 'system';
      },
    },
    phone: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      default: '',
    },
    DOB: {
      type: Date,
    },
    profilePic: {
      type: String,
      default: '',
    },
    coverPictures: {
      type: [String],
      default: [],
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    isConfirmed: {
      type: Boolean,
      default: false,
    },
    isDeactivated: {
      type: Boolean,
      default: false,
    },
    deactivatedAt: {
      type: Date,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
    followers: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    following: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    provider: {
      type: String,
      enum: ['system', 'google'],
      default: 'system',
    },
    googleId: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// تشفير الباسورد قبل الحفظ لو اتغير
userSchema.pre('save', async function (next) {
  if (this.isModified('password') && this.password && !this.password.startsWith('$2')) {
    this.password = await hashPassword(this.password);
  }
  next();
});

// استبعاد الحسابات المحذوفة تلقائيا
userSchema.pre(/^find/, function (this: Query<any, IUser>, next) {
  const filter = this.getFilter();
  if (filter.isDeleted === undefined) {
    this.where({ isDeleted: { $ne: true } });
  }
  next();
});

export const UserModel = mongoose.model<IUser>('User', userSchema);

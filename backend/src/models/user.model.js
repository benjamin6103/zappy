import mongoose from 'mongoose';

export interface IUser {
  _id?: string;
  clerkId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  kyc?: {
    status: 'pending' | 'approved' | 'rejected';
    idNumber?: string;
    idType?: string;
    verifiedAt?: Date;
  };
  preferences?: {
    currency: string;
    theme: 'light' | 'dark';
    notifications: boolean;
    biometric: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new mongoose.Schema<IUser>(
  {
    clerkId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    firstName: {
      type: String,
      trim: true,
    },
    lastName: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    kyc: {
      status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
      },
      idNumber: String,
      idType: String,
      verifiedAt: Date,
    },
    preferences: {
      currency: {
        type: String,
        default: 'USD',
      },
      theme: {
        type: String,
        enum: ['light', 'dark'],
        default: 'light',
      },
      notifications: {
        type: Boolean,
        default: true,
      },
      biometric: {
        type: Boolean,
        default: false,
      },
    },
  },
  { timestamps: true }
);

export default mongoose.model<IUser>('User', userSchema);

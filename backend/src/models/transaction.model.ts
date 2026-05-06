import mongoose from 'mongoose';

export interface ITransaction {
  userId: string;
  type: 'deposit' | 'withdraw' | 'send' | 'receive' | 'crypto_buy' | 'crypto_sell' | 'crypto_swap' | 'investment' | 'chama_contribution' | 'chama_payout';
  amount: number;
  crypto?: string;
  price?: number;
  description?: string;
  status?: 'pending' | 'completed' | 'failed';
  relatedId?: string; // Reference to chama, investment, etc.
  date: Date;
  metadata?: Record<string, any>;
}

const transactionSchema = new mongoose.Schema<ITransaction>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'deposit',
        'withdraw',
        'send',
        'receive',
        'crypto_buy',
        'crypto_sell',
        'crypto_swap',
        'investment',
        'chama_contribution',
        'chama_payout',
      ],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    crypto: String,
    price: Number,
    description: String,
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'completed',
    },
    relatedId: mongoose.Schema.Types.ObjectId,
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    metadata: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

// Index for efficient queries
transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1 });

export default mongoose.model<ITransaction>('Transaction', transactionSchema);

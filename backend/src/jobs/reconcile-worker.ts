import { Job } from 'bull';
import { reconciliationQueue } from './queue';
import Transaction from '../models/transaction.model';
import Wallet from '../models/Wallet';
import logger from '../config/logger';

/**
 * Reconciliation Worker
 * Verifies transaction consistency and handles failed payments
 * Runs daily to ensure data integrity
 */

interface ReconciliationJob {
  type: 'daily' | 'manual' | 'wallet_sync';
  userId?: string;
  startDate?: Date;
  endDate?: Date;
}

export const processReconciliation = async (job: Job<ReconciliationJob>) => {
  const { type, userId, startDate, endDate } = job.data;

  try {
    logger.info(`Starting reconciliation: ${type}`, {
      userId,
      dateRange: startDate && endDate ? `${startDate} to ${endDate}` : 'N/A',
    });

    const query: any = {};
    if (userId) query.userId = userId;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = startDate;
      if (endDate) query.date.$lte = endDate;
    }

    // Get transactions
    const transactions = await Transaction.find(query);
    logger.info(`Found ${transactions.length} transactions for reconciliation`);

    // Check for pending transactions older than 24 hours
    const now = new Date();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const stalePending = transactions.filter(
      (t) => t.status === 'pending' && new Date(t.date) < dayAgo
    );

    logger.info(`Found ${stalePending.length} stale pending transactions`);

    // Mark stale pending as failed
    for (const tx of stalePending) {
      tx.status = 'failed';
      await tx.save();

      // Refund if it was a debit
      if (tx.amount < 0) {
        const wallet = await Wallet.findOne({ userId: tx.userId });
        if (wallet) {
          wallet.balance -= tx.amount; // Subtract negative = add
          await wallet.save();
          logger.info(`Refunded transaction: ${tx._id}`, { amount: -tx.amount });
        }
      }
    }

    // Verify wallet balances match transaction sums
    if (!userId) {
      const wallets = await Wallet.find();
      const verificationResults = [];

      for (const wallet of wallets) {
        const userTransactions = await Transaction.find({ userId: wallet.userId });
        const calculatedBalance = userTransactions.reduce((sum, t) => sum + t.amount, 0);

        if (Math.abs(wallet.balance - calculatedBalance) > 0.01) {
          logger.warn(`Balance mismatch for user ${wallet.userId}`, {
            recorded: wallet.balance,
            calculated: calculatedBalance,
            difference: wallet.balance - calculatedBalance,
          });

          verificationResults.push({
            userId: wallet.userId,
            recorded: wallet.balance,
            calculated: calculatedBalance,
            status: 'mismatch',
          });
        } else {
          verificationResults.push({
            userId: wallet.userId,
            status: 'matched',
          });
        }
      }

      logger.info(`Wallet reconciliation complete`, {
        totalWallets: wallets.length,
        matched: verificationResults.filter((v) => v.status === 'matched').length,
        mismatches: verificationResults.filter((v) => v.status === 'mismatch').length,
      });
    }

    logger.info(`Reconciliation completed: ${type}`);

    return {
      type,
      timestamp: new Date(),
      transactionsProcessed: transactions.length,
      stalePendingProcessed: stalePending.length,
      result: 'success',
    };
  } catch (error) {
    logger.error('Reconciliation worker error:', error);
    throw error;
  }
};

/**
 * Schedule daily reconciliation
 */
export const scheduleDailyReconciliation = async () => {
  try {
    await reconciliationQueue.add(
      { type: 'daily' },
      {
        repeat: {
          cron: '0 2 * * *', // 2 AM daily
        },
        attempts: 2,
        backoff: {
          type: 'fixed',
          delay: 5000,
        },
      }
    );

    logger.info('Daily reconciliation scheduled at 2 AM UTC');
  } catch (error) {
    logger.error('Failed to schedule daily reconciliation:', error);
  }
};

/**
 * Trigger manual reconciliation
 */
export const triggerManualReconciliation = async (userId?: string) => {
  try {
    const job = await reconciliationQueue.add(
      {
        type: 'manual',
        userId,
        startDate: new Date(new Date().getTime() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
      },
      {
        attempts: 2,
        priority: 10,
      }
    );

    logger.info('Manual reconciliation triggered', { jobId: job.id });
    return job;
  } catch (error) {
    logger.error('Failed to trigger manual reconciliation:', error);
    throw error;
  }
};

// Register the processor
reconciliationQueue.process('*', processReconciliation);

export default processReconciliation;

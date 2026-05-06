import { Job } from 'bull';
import { chamaQueue } from './queue';
import Chama from '../models/Chama';
import Wallet from '../models/Wallet';
import Transaction from '../models/transaction.model';
import logger from '../config/logger';

/**
 * Chama Payout Worker
 * Processes scheduled payouts for Chama groups
 * Handles monthly/weekly distributions to members
 */

interface ChamaPayoutJob {
  chamaId: string;
  type: 'monthly' | 'weekly' | 'manual';
  amount?: number;
  recipients?: string[];
}

export const processChamaPayout = async (job: Job<ChamaPayoutJob>) => {
  const { chamaId, type, recipients } = job.data;

  try {
    const chama = await Chama.findById(chamaId);
    if (!chama) {
      throw new Error(`Chama not found: ${chamaId}`);
    }

    logger.info(`Processing ${type} payout for Chama: ${chama.name}`);

    // Calculate payout amount per member
    const totalAmount = chama.total;
    const memberCount = chama.members.length;
    const amountPerMember = totalAmount / memberCount;

    // Process payouts
    const payoutResults = [];
    const membersToPay = recipients || chama.members;

    for (const memberId of membersToPay) {
      try {
        const wallet = await Wallet.findOne({ userId: memberId });
        if (!wallet) {
          logger.warn(`Wallet not found for member: ${memberId}`);
          continue;
        }

        // Add payout to wallet
        wallet.balance += amountPerMember;
        await wallet.save();

        // Record transaction
        await new Transaction({
          userId: memberId,
          type: 'chama_payout',
          amount: amountPerMember,
          description: `Chama payout from ${chama.name}`,
          relatedId: chamaId,
          status: 'completed',
        }).save();

        payoutResults.push({
          memberId,
          amount: amountPerMember,
          status: 'success',
        });

        logger.debug(`Payout processed for ${memberId}: $${amountPerMember}`);
      } catch (error) {
        logger.error(`Failed to process payout for ${memberId}:`, error);
        payoutResults.push({
          memberId,
          amount: amountPerMember,
          status: 'failed',
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Reset chama total after payout
    chama.total = 0;
    await chama.save();

    logger.info(`Chama payout completed for ${chama.name}`, {
      totalAmount,
      memberCount,
      successCount: payoutResults.filter((r) => r.status === 'success').length,
      failureCount: payoutResults.filter((r) => r.status === 'failed').length,
    });

    return {
      chamaId,
      type,
      totalAmount,
      payoutResults,
      completedAt: new Date(),
    };
  } catch (error) {
    logger.error('Chama payout worker error:', error);
    throw error;
  }
};

/**
 * Schedule recurring chama payouts
 * Setup in worker initialization
 */
export const scheduleChamaPayout = async (
  chamaId: string,
  frequency: 'weekly' | 'monthly',
  dayOfWeek?: number,
  dayOfMonth?: number
) => {
  try {
    // Use job scheduling (cron pattern)
    if (frequency === 'weekly' && dayOfWeek !== undefined) {
      await chamaQueue.add(
        { chamaId, type: 'weekly' },
        {
          repeat: {
            cron: `0 0 * * ${dayOfWeek}`, // UTC time
          },
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        }
      );
    } else if (frequency === 'monthly' && dayOfMonth !== undefined) {
      await chamaQueue.add(
        { chamaId, type: 'monthly' },
        {
          repeat: {
            cron: `0 0 ${dayOfMonth} * *`,
          },
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        }
      );
    }

    logger.info(`Scheduled ${frequency} payout for chama: ${chamaId}`);
  } catch (error) {
    logger.error('Failed to schedule chama payout:', error);
    throw error;
  }
};

// Register the processor
chamaQueue.process('*', processChamaPayout);

export default processChamaPayout;

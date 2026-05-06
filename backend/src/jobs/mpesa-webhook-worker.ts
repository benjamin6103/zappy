import { Job } from 'bull';
import { webhookQueue } from './queue';
import Transaction from '../models/transaction.model';
import Wallet from '../models/Wallet';
import logger from '../config/logger';

/**
 * M-Pesa Webhook Worker
 * Processes incoming M-Pesa payment callbacks
 * Handles STK push confirmations and B2C payment results
 */

interface MpesaWebhookJob {
  eventType: 'stk_push' | 'b2c_result' | 'timeout';
  userId: string;
  amount: number;
  reference: string;
  receipt?: string;
  resultCode?: number;
  resultDesc?: string;
}

export const processMpesaWebhook = async (job: Job<MpesaWebhookJob>) => {
  const { eventType, userId, amount, reference, receipt, resultCode, resultDesc } = job.data;

  try {
    logger.info(`Processing M-Pesa webhook: ${eventType}`, {
      userId,
      amount,
      reference,
    });

    const wallet = await Wallet.findOne({ userId });
    if (!wallet) {
      throw new Error(`Wallet not found for user: ${userId}`);
    }

    let transactionType = 'deposit';
    let status = 'completed';
    let description = '';

    if (eventType === 'stk_push') {
      // STK push successful - deposit
      if (resultCode === 0) {
        transactionType = 'deposit';
        status = 'completed';
        description = `M-Pesa deposit - ${receipt}`;
        wallet.balance += amount;
      } else {
        status = 'failed';
        description = `M-Pesa deposit failed - ${resultDesc || 'Unknown error'}`;
      }
    } else if (eventType === 'b2c_result') {
      // B2C payment result - withdrawal
      transactionType = 'withdraw';
      if (resultCode === 0) {
        status = 'completed';
        description = `M-Pesa withdrawal - ${receipt}`;
      } else {
        status = 'failed';
        description = `M-Pesa withdrawal failed - ${resultDesc || 'Unknown error'}`;
        // Refund wallet if withdrawal failed
        wallet.balance += amount;
      }
    } else if (eventType === 'timeout') {
      // Transaction timeout
      status = 'failed';
      description = 'M-Pesa transaction timeout';
      if (transactionType === 'withdraw') {
        wallet.balance += amount; // Refund
      }
    }

    // Save wallet
    await wallet.save();

    // Record transaction
    const transaction = await new Transaction({
      userId,
      type: transactionType,
      amount: transactionType === 'deposit' ? amount : -amount,
      status,
      description,
      metadata: {
        mpesaReference: reference,
        mpesaReceipt: receipt,
        resultCode,
        resultDesc,
      },
    }).save();

    logger.info(`M-Pesa webhook processed successfully`, {
      userId,
      transactionId: transaction._id,
      status,
    });

    return {
      transactionId: transaction._id,
      status,
      walletBalance: wallet.balance,
      processedAt: new Date(),
    };
  } catch (error) {
    logger.error('M-Pesa webhook worker error:', error);
    throw error;
  }
};

/**
 * Queue M-Pesa webhook for processing
 */
export const queueMpesaWebhook = async (webhookData: MpesaWebhookJob) => {
  try {
    const job = await webhookQueue.add(webhookData, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: true,
    });

    logger.debug('M-Pesa webhook queued:', { jobId: job.id });
    return job;
  } catch (error) {
    logger.error('Failed to queue M-Pesa webhook:', error);
    throw error;
  }
};

// Register the processor
webhookQueue.process('*', processMpesaWebhook);

export default processMpesaWebhook;

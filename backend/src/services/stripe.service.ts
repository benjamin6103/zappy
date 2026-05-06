import Stripe from 'stripe';
import env from '../config/env';
import logger from '../config/logger';

const stripe = new Stripe(env.stripeSecretKey, {
  apiVersion: '2024-12-18.acacia',
});

/**
 * Service for Stripe payment operations
 */
export const stripeService = {
  /**
   * Create payment intent for deposit
   */
  createPaymentIntent: async (
    userId: string,
    amount: number,
    currency = 'usd'
  ): Promise<{ clientSecret: string; id: string }> => {
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        metadata: {
          userId,
          type: 'deposit',
        },
      });

      return {
        clientSecret: paymentIntent.client_secret || '',
        id: paymentIntent.id,
      };
    } catch (error) {
      logger.error('Failed to create payment intent', error);
      throw error;
    }
  },

  /**
   * Retrieve payment intent status
   */
  getPaymentIntent: async (intentId: string) => {
    try {
      return await stripe.paymentIntents.retrieve(intentId);
    } catch (error) {
      logger.error('Failed to retrieve payment intent', error);
      throw error;
    }
  },

  /**
   * Create refund
   */
  createRefund: async (
    paymentIntentId: string,
    amount?: number,
    reason?: string
  ) => {
    try {
      return await stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: amount ? Math.round(amount * 100) : undefined,
        reason: reason as any,
      });
    } catch (error) {
      logger.error('Failed to create refund', error);
      throw error;
    }
  },

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature: (
    body: string,
    signature: string
  ): Record<string, any> | null => {
    try {
      return stripe.webhooks.constructEvent(
        body,
        signature,
        env.stripeWebhookSecret
      ) as any;
    } catch (error) {
      logger.error('Webhook signature verification failed', error);
      return null;
    }
  },
};

export default stripeService;

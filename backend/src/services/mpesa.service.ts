import axios from 'axios';
import env from '../config/env';
import logger from '../config/logger';

/**
 * Service for M-Pesa operations
 * Handles STK Push (deposit) and B2C (withdrawal)
 */
export const mpesaService = {
  /**
   * Get M-Pesa access token
   */
  getAccessToken: async (): Promise<string> => {
    try {
      const auth = Buffer.from(
        `${env.mpesaConsumerKey}:${env.mpesaConsumerSecret}`
      ).toString('base64');

      const baseUrl =
        env.mpesaEnvironment === 'production'
          ? 'https://api.safaricom.co.ke'
          : 'https://sandbox.safaricom.co.ke';

      const response = await axios.get(`${baseUrl}/oauth/v1/generate`, {
        params: { grant_type: 'client_credentials' },
        headers: { Authorization: `Basic ${auth}` },
      });

      return response.data.access_token;
    } catch (error) {
      logger.error('Failed to get M-Pesa access token', error);
      throw new Error('Failed to authenticate with M-Pesa');
    }
  },

  /**
   * Initiate STK Push for deposit
   */
  initiateSTKPush: async (
    phone: string,
    amount: number,
    userId: string
  ): Promise<{ requestId: string; responseCode: string }> => {
    try {
      const token = await mpesaService.getAccessToken();
      const timestamp = new Date()
        .toISOString()
        .replace(/[-:T.]/g, '')
        .slice(0, 14);
      const password = Buffer.from(
        `${env.mpesaShortcode}${env.mpesaPasskey}${timestamp}`
      ).toString('base64');

      const baseUrl =
        env.mpesaEnvironment === 'production'
          ? 'https://api.safaricom.co.ke'
          : 'https://sandbox.safaricom.co.ke';

      const response = await axios.post(
        `${baseUrl}/mpesa/stkpush/v1/processrequest`,
        {
          BusinessShortCode: env.mpesaShortcode,
          Password: password,
          Timestamp: timestamp,
          TransactionType: 'CustomerPayBillOnline',
          Amount: amount,
          PartyA: phone.replace(/\D/g, ''), // Ensure only digits
          PartyB: env.mpesaShortcode,
          PhoneNumber: phone.replace(/\D/g, ''),
          CallBackURL: `${env.baseUrl}/api/mpesa/callback`,
          AccountReference: userId,
          TransactionDesc: 'Branes Wallet Deposit',
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      return {
        requestId: response.data.RequestID,
        responseCode: response.data.ResponseCode,
      };
    } catch (error) {
      logger.error('Failed to initiate STK Push', error);
      throw error;
    }
  },

  /**
   * Initiate B2C payment (withdrawal)
   */
  initiateB2CPayment: async (
    phone: string,
    amount: number,
    userId: string,
    commandId = 'BusinessPayment'
  ): Promise<{ conversationId: string; responseCode: string }> => {
    try {
      const token = await mpesaService.getAccessToken();
      const securityCredential = Buffer.from(
        env.mpesaInitiatorPassword
      ).toString('base64');

      const baseUrl =
        env.mpesaEnvironment === 'production'
          ? 'https://api.safaricom.co.ke'
          : 'https://sandbox.safaricom.co.ke';

      const response = await axios.post(
        `${baseUrl}/mpesa/b2c/v1/paymentrequest`,
        {
          InitiatorName: env.mpesaInitiatorName,
          SecurityCredential: securityCredential,
          CommandID: commandId,
          Amount: amount,
          PartyA: env.mpesaShortcode,
          PartyB: phone.replace(/\D/g, ''),
          Remarks: 'Branes Withdrawal',
          QueueTimeOutURL: `${env.baseUrl}/api/mpesa/timeout`,
          ResultURL: `${env.baseUrl}/api/mpesa/b2c-callback`,
          Occasion: userId,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      return {
        conversationId: response.data.ConversationID,
        responseCode: response.data.ResponseCode,
      };
    } catch (error) {
      logger.error('Failed to initiate B2C payment', error);
      throw error;
    }
  },

  /**
   * Query transaction status
   */
  queryTransactionStatus: async (
    conversationId: string,
    originatorConversationId: string
  ) => {
    try {
      const token = await mpesaService.getAccessToken();
      const timestamp = new Date()
        .toISOString()
        .replace(/[-:T.]/g, '')
        .slice(0, 14);

      const baseUrl =
        env.mpesaEnvironment === 'production'
          ? 'https://api.safaricom.co.ke'
          : 'https://sandbox.safaricom.co.ke';

      const response = await axios.post(
        `${baseUrl}/mpesa/transactionstatus/v1/query`,
        {
          Initiator: env.mpesaInitiatorName,
          SecurityCredential: Buffer.from(env.mpesaInitiatorPassword).toString(
            'base64'
          ),
          CommandID: 'TransactionStatusQuery',
          TransactionID: conversationId,
          OriginatorConversationID: originatorConversationId,
          ResultURL: `${env.baseUrl}/api/mpesa/status-callback`,
          QueueTimeOutURL: `${env.baseUrl}/api/mpesa/timeout`,
          Remarks: 'Branes Transaction Query',
          Occasion: 'Branes',
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      return response.data;
    } catch (error) {
      logger.error('Failed to query transaction status', error);
      throw error;
    }
  },
};

export default mpesaService;

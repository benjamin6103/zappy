import OpenAI from 'openai';
import env from '../config/env';
import logger from '../config/logger';

const openai = new OpenAI({
  apiKey: env.openaiApiKey,
});

/**
 * Service for AI financial advisor operations
 * Uses OpenAI GPT to provide financial insights and recommendations
 */
export const aiService = {
  /**
   * Chat with AI financial advisor
   */
  chat: async (message: string, conversationHistory: any[] = []): Promise<string> => {
    try {
      if (!env.openaiApiKey) {
        logger.warn('OpenAI API key not configured');
        return 'AI advisor is not available. Please configure OpenAI API key.';
      }

      const messages = [
        {
          role: 'system' as const,
          content: `You are Branes Financial Advisor, an expert financial consultant helping users manage their wallets, investments, cryptocurrency, and group savings (Chama). 
          
          Be concise, practical, and conversational. Provide actionable financial advice while being respectful of the user's context.
          
          Key features you help with:
          - Wallet management (deposits, withdrawals, balance tracking)
          - Cryptocurrency trading and market analysis
          - Chama (group savings) participation and management
          - Investment portfolio optimization
          - Spending analysis and budgeting
          - Financial goals planning`,
        },
        ...conversationHistory,
        {
          role: 'user' as const,
          content: message,
        },
      ];

      const completion = await openai.chat.completions.create({
        model: env.openaiModel,
        messages,
        temperature: 0.7,
        max_tokens: 500,
      });

      return completion.choices[0]?.message?.content || 'Unable to generate response';
    } catch (error) {
      logger.error('AI chat error', error);
      throw new Error('Failed to process chat message');
    }
  },

  /**
   * Generate spending analysis
   */
  analyzeSpending: async (
    transactions: any[],
    timeframe = '30days'
  ): Promise<string> => {
    try {
      if (!env.openaiApiKey) {
        return 'AI analysis not available';
      }

      const transactionSummary = transactions
        .slice(0, 10)
        .map(
          (t) => `${t.type}: ${t.amount} (${new Date(t.date).toLocaleDateString()})`
        )
        .join('\n');

      const prompt = `Analyze these transactions from the last ${timeframe} and provide spending insights:
      ${transactionSummary}
      
      Provide:
      1. Spending patterns
      2. Areas to optimize
      3. 2-3 actionable recommendations
      
      Keep it concise (3-4 sentences max).`;

      const completion = await openai.chat.completions.create({
        model: env.openaiModel,
        messages: [
          {
            role: 'system' as const,
            content: 'You are a financial analyst. Provide concise spending analysis.',
          },
          {
            role: 'user' as const,
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      return completion.choices[0]?.message?.content || 'Unable to analyze spending';
    } catch (error) {
      logger.error('Spending analysis error', error);
      throw error;
    }
  },

  /**
   * Generate investment recommendations
   */
  getRecommendations: async (
    wallet: any,
    holdings: any[],
    goals: any[] = []
  ): Promise<string> => {
    try {
      if (!env.openaiApiKey) {
        return 'AI recommendations not available';
      }

      const holdingsSummary = holdings
        .map((h) => `${h.symbol}: ${h.amount} (value: $${h.value})`)
        .join(', ');

      const prompt = `Based on this profile, provide investment recommendations:
      - Wallet Balance: $${wallet?.balance || 0}
      - Current Holdings: ${holdingsSummary || 'None'}
      - Goals: ${goals.length > 0 ? goals.map((g) => g.name).join(', ') : 'Not specified'}
      
      Provide 2-3 specific, actionable recommendations considering risk tolerance.`;

      const completion = await openai.chat.completions.create({
        model: env.openaiModel,
        messages: [
          {
            role: 'system' as const,
            content:
              'You are an investment advisor. Provide personalized, practical investment recommendations.',
          },
          {
            role: 'user' as const,
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      return completion.choices[0]?.message?.content || 'Unable to generate recommendations';
    } catch (error) {
      logger.error('Recommendations error', error);
      throw error;
    }
  },

  /**
   * Analyze financial goals progress
   */
  analyzeGoalsProgress: async (goals: any[]): Promise<string> => {
    try {
      if (!env.openaiApiKey) {
        return 'AI analysis not available';
      }

      const goalsSummary = goals
        .map(
          (g) =>
            `${g.name}: $${g.target} (current: $${g.current}, ${((g.current / g.target) * 100).toFixed(1)}%)`
        )
        .join('\n');

      const prompt = `Analyze progress on these financial goals and provide motivation:
      ${goalsSummary}
      
      Provide:
      1. Progress assessment
      2. Which goal is most achievable soon
      3. Tips to accelerate progress
      
      Keep it encouraging and concise.`;

      const completion = await openai.chat.completions.create({
        model: env.openaiModel,
        messages: [
          {
            role: 'system' as const,
            content:
              'You are a financial coach. Provide encouraging analysis of goal progress.',
          },
          {
            role: 'user' as const,
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      return completion.choices[0]?.message?.content || 'Unable to analyze goals';
    } catch (error) {
      logger.error('Goals analysis error', error);
      throw error;
    }
  },
};

export default aiService;

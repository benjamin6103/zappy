const OpenAI = require('openai');
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const Transaction = require('../models/transaction.model');
const Joi = require('joi');
const logger = require('../config/logger');

/**
 * AI Controller
 * Provides financial AI advisory features
 */

exports.chat = async (req, res) => {
  const schema = Joi.object({ prompt: Joi.string().required() });
  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: { message: error.details[0].message } });

  try {
    const { prompt } = value;
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are Branes Financial Advisor, an expert helping users with wallets, investments, crypto, and Chama (group savings).
          Be concise, practical, and conversational. Provide actionable financial advice.`,
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 500,
    });
    res.json({ response: completion.choices[0].message.content });
  } catch (err) {
    logger.error('AI chat error', err);
    res.status(500).json({ error: { message: 'AI service error' } });
  }
};

exports.getInsights = async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.auth.userId }).limit(10);
    
    if (transactions.length === 0) {
      return res.json({
        insights: {
          message: 'No transactions yet. Start using Branes to get insights.',
          suggestions: ['Make your first deposit', 'Buy some crypto', 'Join a Chama'],
        },
      });
    }

    const transactionSummary = transactions
      .map(t => `${t.type}: ${t.amount} (${new Date(t.date).toLocaleDateString()})`)
      .join(', ');

    const prompt = `Analyze these transactions and provide 3 key insights: ${transactionSummary}. Keep each insight to 1 sentence.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: 'You are a financial analyst. Provide concise transaction insights.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 300,
    });

    res.json({
      insights: {
        analysis: completion.choices[0].message.content,
        transactionCount: transactions.length,
        dateRange: {
          from: transactions[transactions.length - 1]?.date,
          to: transactions[0]?.date,
        },
      },
    });
  } catch (err) {
    logger.error('Get insights error', err);
    res.status(500).json({ error: { message: 'Failed to generate insights' } });
  }
};

exports.getRecommendations = async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.auth.userId }).limit(10);
    
    const prompt = `Based on these financial patterns, provide 3 investment recommendations: ${
      transactions.map(t => t.type).join(', ') || 'No activity yet'
    }. Keep recommendations practical and actionable.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: 'You are an investment advisor for a fintech platform. Provide personalized recommendations.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 300,
    });

    res.json({
      recommendations: completion.choices[0].message.content,
    });
  } catch (err) {
    logger.error('Get recommendations error', err);
    res.status(500).json({ error: { message: 'Failed to generate recommendations' } });
  }
};

exports.analyzeSpending = async (req, res) => {
  try {
    const { timeframe = '30days' } = req.query;
    const daysMap = { '7days': 7, '30days': 30, '90days': 90, 'all': 999 };
    const days = daysMap[timeframe] || 30;

    const since = new Date();
    since.setDate(since.getDate() - days);

    const transactions = await Transaction.find({
      userId: req.auth.userId,
      date: { $gte: since },
    }).sort({ date: -1 });

    if (transactions.length === 0) {
      return res.json({ analysis: 'No transactions in this timeframe.' });
    }

    const spending = transactions
      .filter(t => t.amount < 0)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);

    const earning = transactions
      .filter(t => t.amount > 0)
      .reduce((sum, t) => sum + t.amount, 0);

    const prompt = `User spending: $${spending}, Income: $${earning} in ${timeframe}. Provide brief spending analysis with 2 tips.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: 'You are a financial coach. Provide spending analysis.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 200,
    });

    res.json({
      analysis: completion.choices[0].message.content,
      stats: {
        spending: -spending,
        earning,
        net: earning - spending,
        transactionCount: transactions.length,
        period: timeframe,
      },
    });
  } catch (err) {
    logger.error('Analyze spending error', err);
    res.status(500).json({ error: { message: 'Failed to analyze spending' } });
  }
};

exports.analyzeGoals = async (req, res) => {
  try {
    // For now, return mock goal analysis
    // In future, this would query a Goal model
    res.json({
      goals: [],
      message: 'Set financial goals in the app to get personalized goal analysis.',
    });
  } catch (err) {
    logger.error('Analyze goals error', err);
    res.status(500).json({ error: { message: 'Failed to analyze goals' } });
  }
};
const express = require('express');
const {
  chat,
  getInsights,
  getRecommendations,
  analyzeSpending,
  analyzeGoals,
} = require('../controllers/aiController');
const { authMiddleware } = require('../middleware/auth.middleware');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

/**
 * POST /api/ai/chat
 * Chat with AI financial advisor
 * Body: { prompt: string }
 */
router.post('/chat', chat);

/**
 * GET /api/ai/insights
 * Get AI financial insights based on user's transactions
 */
router.get('/insights', getInsights);

/**
 * GET /api/ai/recommendations
 * Get personalized investment recommendations
 */
router.get('/recommendations', getRecommendations);

/**
 * GET /api/ai/analyze-spending?timeframe=30days
 * Analyze spending patterns
 * Query params: timeframe (7days, 30days, 90days, all)
 */
router.get('/analyze-spending', analyzeSpending);

/**
 * GET /api/ai/analyze-goals
 * Analyze financial goals progress
 */
router.get('/analyze-goals', analyzeGoals);

module.exports = router;
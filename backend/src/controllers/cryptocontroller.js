import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { AppError, asyncHandler } from '../middleware/error.middleware';
import User from '../models/user.model';
import Transaction from '../models/transaction.model';
import { cryptoService } from '../services/coinmarket.service';
import logger from '../config/logger';
import Joi from 'joi';

/**
 * Crypto Controller
 * Handles cryptocurrency operations: holdings, prices, trades, history
 */

export const getCryptoHoldings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const user = await User.findOne({ clerkId: req.auth?.userId });
    if (!user) throw new AppError(404, 'User not found');

    // Get crypto holdings from transactions
    const cryptoTransactions = await Transaction.find({
      userId: req.auth?.userId,
      type: { $in: ['crypto_buy', 'crypto_sell', 'crypto_swap'] },
    });

    // Aggregate holdings
    const holdings: { [key: string]: { amount: number; cost: number } } = {};

    for (const tx of cryptoTransactions) {
      const { crypto, amount, price } = tx as any;
      if (!holdings[crypto]) {
        holdings[crypto] = { amount: 0, cost: 0 };
      }
      holdings[crypto].amount += amount;
      holdings[crypto].cost += amount * (price || 0);
    }

    // Get current prices
    const symbols = Object.keys(holdings);
    const prices = await cryptoService.getPrices(symbols);

    // Calculate values and changes
    const formattedHoldings = symbols.map((symbol) => {
      const holding = holdings[symbol];
      const priceData = prices.find((p) => p.symbol === symbol);
      const currentValue = holding.amount * (priceData?.price || 0);
      const gainLoss = currentValue - holding.cost;
      const gainLossPercent = holding.cost > 0 ? (gainLoss / holding.cost) * 100 : 0;

      return {
        symbol,
        amount: holding.amount,
        value: currentValue,
        cost: holding.cost,
        gainLoss,
        gainLossPercent,
        currentPrice: priceData?.price || 0,
        change24h: priceData?.change24h || 0,
      };
    });

    res.json({
      holdings: formattedHoldings,
      portfolio: {
        total: formattedHoldings.reduce((sum, h) => sum + h.value, 0),
        gainLoss: formattedHoldings.reduce((sum, h) => sum + h.gainLoss, 0),
        gainLossPercent:
          formattedHoldings.length > 0
            ? (formattedHoldings.reduce((sum, h) => sum + h.gainLoss, 0) /
                formattedHoldings.reduce((sum, h) => sum + h.cost, 0)) *
              100
            : 0,
      },
    });
  }
);

export const getCryptoPrices = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { symbols } = req.query;

    if (!symbols || typeof symbols !== 'string') {
      throw new AppError(400, 'symbols parameter required');
    }

    const symbolList = symbols.split(',');
    const prices = await cryptoService.getPrices(symbolList);

    res.json({ prices });
  }
);

export const executeTrade = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    // Validation
    const schema = Joi.object({
      from: Joi.string().required(),
      to: Joi.string().required(),
      amount: Joi.number().positive().required(),
    });

    const { error, value } = schema.validate(req.body);
    if (error) throw new AppError(400, error.details[0].message);

    const { from, to, amount } = value;

    // Validate trade
    const validationError = cryptoService.validateTrade(from, to, amount);
    if (validationError) throw new AppError(400, validationError);

    // Calculate output
    const outputAmount = await cryptoService.calculateTradeOutput(from, to, amount);

    // Get prices for recording
    const prices = await cryptoService.getPrices([from, to]);
    const fromPrice = prices.find((p) => p.symbol === from)?.price || 0;
    const toPrice = prices.find((p) => p.symbol === to)?.price || 0;

    // Record transactions
    await Promise.all([
      new Transaction({
        userId: req.auth?.userId,
        type: 'crypto_sell',
        amount: -amount,
        crypto: from,
        price: fromPrice,
        description: `Sold ${amount} ${from}`,
      }).save(),
      new Transaction({
        userId: req.auth?.userId,
        type: 'crypto_buy',
        amount: outputAmount,
        crypto: to,
        price: toPrice,
        description: `Bought ${outputAmount.toFixed(8)} ${to}`,
      }).save(),
    ]);

    logger.info(`Crypto trade executed: ${amount} ${from} -> ${outputAmount.toFixed(8)} ${to}`, {
      userId: req.auth?.userId,
    });

    res.json({
      message: 'Trade executed successfully',
      from: {
        symbol: from,
        amount,
        price: fromPrice,
        total: amount * fromPrice,
      },
      to: {
        symbol: to,
        amount: outputAmount,
        price: toPrice,
        total: outputAmount * toPrice,
      },
    });
  }
);

export const getTradeHistory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { limit = '10' } = req.query;
    const limitNum = Math.min(parseInt(limit as string) || 10, 100);

    const trades = await Transaction.find({
      userId: req.auth?.userId,
      type: { $in: ['crypto_buy', 'crypto_sell'] },
    })
      .sort({ date: -1 })
      .limit(limitNum);

    res.json({
      trades: trades.map((t) => ({
        id: t._id,
        type: t.type,
        crypto: (t as any).crypto,
        amount: t.amount,
        price: (t as any).price,
        date: t.date,
        description: t.description,
      })),
    });
  }
);

export const getWalletBalance = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { symbol } = req.params;

    if (!symbol) throw new AppError(400, 'Symbol required');

    const holding = await Transaction.findOne({
      userId: req.auth?.userId,
      crypto: symbol,
    }).sort({ date: -1 });

    const prices = await cryptoService.getPrices([symbol]);
    const priceData = prices[0];

    res.json({
      symbol,
      amount: holding?.amount || 0,
      price: priceData.price,
      value: (holding?.amount || 0) * priceData.price,
      change24h: priceData.change24h,
    });
  }
);

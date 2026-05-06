import axios from 'axios';
import env from '../config/env';
import logger from '../config/logger';

interface CryptoHolding {
  symbol: string;
  amount: number;
  value: number;
  change24h: number;
}

interface CryptoPrice {
  symbol: string;
  price: number;
  change24h: number;
  marketCap: number;
  volume24h: number;
}

/**
 * Service for cryptocurrency operations
 * Uses CoinMarketCap for price data and Web3 for smart contracts
 */
export const cryptoService = {
  /**
   * Get current cryptocurrency prices from CoinMarketCap
   */
  getPrices: async (symbols: string[]): Promise<CryptoPrice[]> => {
    try {
      if (!env.coinMarketCapApiKey) {
        logger.warn('CoinMarketCap API key not configured');
        return mockCryptoPrices(symbols);
      }

      const response = await axios.get(
        'https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest',
        {
          params: {
            symbol: symbols.join(','),
            convert: 'USD',
          },
          headers: {
            'X-CMC_PRO_API_KEY': env.coinMarketCapApiKey,
          },
        }
      );

      const pricesMap: CryptoPrice[] = [];
      for (const [symbol, data] of Object.entries(response.data.data)) {
        const cryptoData = data as any;
        pricesMap.push({
          symbol,
          price: cryptoData.quote.USD.price,
          change24h: cryptoData.quote.USD.percent_change_24h,
          marketCap: cryptoData.quote.USD.market_cap,
          volume24h: cryptoData.quote.USD.volume_24h,
        });
      }

      return pricesMap;
    } catch (error) {
      logger.error('Failed to fetch crypto prices', error);
      return mockCryptoPrices(symbols);
    }
  },

  /**
   * Validate crypto trade parameters
   */
  validateTrade: (from: string, to: string, amount: number): string | null => {
    if (!from || !to) return 'Missing from or to symbol';
    if (from === to) return 'Cannot trade same currency';
    if (amount <= 0) return 'Amount must be greater than 0';
    return null;
  },

  /**
   * Calculate trade output amount (simplified)
   */
  calculateTradeOutput: async (
    from: string,
    to: string,
    amount: number
  ): Promise<number> => {
    try {
      const prices = await cryptoService.getPrices([from, to]);
      const fromPrice = prices.find((p) => p.symbol === from)?.price || 1;
      const toPrice = prices.find((p) => p.symbol === to)?.price || 1;

      return (amount * fromPrice) / toPrice;
    } catch (error) {
      logger.error('Failed to calculate trade output', error);
      return 0;
    }
  },
};

/**
 * Mock crypto prices for development/fallback
 */
function mockCryptoPrices(symbols: string[]): CryptoPrice[] {
  const mockData: { [key: string]: CryptoPrice } = {
    BTC: {
      symbol: 'BTC',
      price: 43500,
      change24h: 2.5,
      marketCap: 850000000000,
      volume24h: 25000000000,
    },
    ETH: {
      symbol: 'ETH',
      price: 2300,
      change24h: 1.8,
      marketCap: 276000000000,
      volume24h: 12000000000,
    },
    USDT: {
      symbol: 'USDT',
      price: 1.0,
      change24h: 0.01,
      marketCap: 95000000000,
      volume24h: 50000000000,
    },
    MATIC: {
      symbol: 'MATIC',
      price: 0.8,
      change24h: 3.2,
      marketCap: 8000000000,
      volume24h: 400000000,
    },
  };

  return symbols.map((symbol) => mockData[symbol] || {
    symbol,
    price: 0,
    change24h: 0,
    marketCap: 0,
    volume24h: 0,
  });
}

export default cryptoService;

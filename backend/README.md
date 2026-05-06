# Branes Backend API Documentation

## Overview

Branes is a comprehensive fintech super-app backend built with Node.js, Express, MongoDB, and integrations with Stripe, M-Pesa, OpenAI, and crypto markets.

### Key Features

- **Wallet Management**: Deposits (Stripe, M-Pesa) and withdrawals
- **Cryptocurrency Trading**: Buy, sell, swap crypto with real market prices
- **Chama (Group Savings)**: Manage group savings pools with scheduled payouts
- **AI Financial Advisor**: OpenAI-powered personalized financial advice
- **Investment Tracking**: Monitor investment portfolios
- **Transaction History**: Comprehensive transaction logging and reconciliation
- **Job Queues**: Asynchronous processing with Bull/Redis for payouts and webhooks
- **Authentication**: Clerk integration for user authentication
- **Rate Limiting**: API protection with configurable rate limits
- **Error Handling**: Comprehensive error handling and logging

## Setup

### Prerequisites

- Node.js 18+
- MongoDB instance (local or Atlas)
- Redis (for job queues)
- API Keys: Clerk, Stripe, M-Pesa, OpenAI, CoinMarketCap

### Installation

```bash
cd backend
npm install
```

### Environment Variables

Create a `.env` file with:

```env
# Server
PORT=3000
NODE_ENV=development

# MongoDB - REQUIRED
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/branes

# Clerk Auth - REQUIRED
CLERK_SECRET_KEY=sk_test_your_key
CLERK_PUBLISHABLE_KEY=pk_test_your_key

# Stripe - REQUIRED
STRIPE_SECRET_KEY=sk_test_your_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_key
STRIPE_WEBHOOK_SECRET=whsec_your_secret

# M-Pesa - REQUIRED
MPESA_CONSUMER_KEY=your_key
MPESA_CONSUMER_SECRET=your_secret
MPESA_SHORTCODE=174379
MPESA_PASSKEY=your_passkey
MPESA_INITIATOR_NAME=testapi
MPESA_INITIATOR_PASSWORD=your_password
MPESA_ENVIRONMENT=sandbox  # or 'production'

# OpenAI - REQUIRED
OPENAI_API_KEY=sk-your_key
OPENAI_MODEL=gpt-4o

# Optional
COINMARKETCAP_API_KEY=your_key
WEB3_PROVIDER_URL=https://eth-mainnet.g.alchemy.com/v2/your_key
REDIS_URL=redis://localhost:6379
BASE_URL=http://localhost:3000
FRONTEND_URL=exp://localhost:8081
LOG_LEVEL=info
```

### Running the Server

```bash
# Development with nodemon
npm run dev

# Production
npm start

# Build TypeScript
npm run build

# Watch TypeScript
npm run build:watch
```

## API Endpoints

### Authentication

All endpoints (except webhooks) require Bearer token in Authorization header:

```
Authorization: Bearer <clerk_token>
```

### Wallet Endpoints

#### Get Wallet Balance
- **GET** `/api/wallet/balance`
- **Response**: `{ amount: number }`

#### Initiate Stripe Deposit
- **POST** `/api/wallet/deposit/stripe`
- **Body**: `{ amount: number }`
- **Response**: `{ clientSecret: string }`
- **Frontend**: Use with Stripe SDK to complete payment

#### Initiate M-Pesa Deposit
- **POST** `/api/wallet/deposit/mpesa`
- **Body**: `{ amount: number, phone: string }`
- **Response**: `{ message: string }`
- **Note**: User will see STK push on their phone

#### Withdraw via M-Pesa
- **POST** `/api/wallet/withdraw/mpesa`
- **Body**: `{ amount: number, phone: string }`
- **Response**: `{ message: string }`
- **Validation**: Checks wallet balance before processing

### Cryptocurrency Endpoints

#### Get Crypto Holdings
- **GET** `/api/crypto/holdings`
- **Response**:
  ```json
  {
    "holdings": [
      {
        "symbol": "BTC",
        "amount": 0.5,
        "value": 21750,
        "cost": 20000,
        "gainLoss": 1750,
        "gainLossPercent": 8.75,
        "currentPrice": 43500,
        "change24h": 2.5
      }
    ],
    "portfolio": {
      "total": 21750,
      "gainLoss": 1750,
      "gainLossPercent": 8.75
    }
  }
  ```

#### Get Crypto Prices
- **GET** `/api/crypto/prices?symbols=BTC,ETH,MATIC`
- **Response**:
  ```json
  {
    "prices": [
      {
        "symbol": "BTC",
        "price": 43500,
        "change24h": 2.5,
        "marketCap": 850000000000,
        "volume24h": 25000000000
      }
    ]
  }
  ```

#### Execute Crypto Trade
- **POST** `/api/crypto/trade`
- **Body**:
  ```json
  {
    "from": "BTC",
    "to": "ETH",
    "amount": 0.5
  }
  ```
- **Response**: Trade confirmation with input/output amounts

#### Get Trade History
- **GET** `/api/crypto/trades?limit=10`
- **Response**: Array of past trades with timestamps

#### Get Wallet Balance (Single Symbol)
- **GET** `/api/crypto/balance/:symbol`
- **Response**: `{ symbol, amount, price, value, change24h }`

### Transaction Endpoints

#### Get Transactions
- **GET** `/api/transactions`
- **Query**: `?type=deposit&limit=50&skip=0`
- **Response**: Array of transactions with pagination

#### Get Transaction Details
- **GET** `/api/transactions/:id`
- **Response**: Single transaction with full metadata

### Chama Endpoints

#### Create Chama
- **POST** `/api/chamas`
- **Body**: `{ name: string, description?: string, frequency?: 'weekly'|'monthly' }`
- **Response**: Created chama with generated ID

#### Get User's Chamas
- **GET** `/api/chamas`
- **Response**: Array of chamas where user is member

#### Join Chama
- **POST** `/api/chamas/join`
- **Body**: `{ chamaId: string }`
- **Response**: Updated chama with user added

#### Contribute to Chama
- **POST** `/api/chamas/:id/contribute`
- **Body**: `{ amount: number }`
- **Response**: Transaction confirmation

#### Get Chama Details
- **GET** `/api/chamas/:id`
- **Response**: Chama with members, contributions, schedule

#### Get Chama Payouts
- **GET** `/api/chamas/:id/payouts`
- **Response**: Historical payouts and next payout date

### Investment Endpoints

#### Create Investment
- **POST** `/api/investments`
- **Body**: `{ type: string, amount: number }`
- **Response**: Investment confirmation

#### Get Investments
- **GET** `/api/investments`
- **Response**: Array of user's investments

#### Get Investment Details
- **GET** `/api/investments/:id`
- **Response**: Single investment with performance metrics

### AI Advisor Endpoints

#### Chat with AI
- **POST** `/api/ai/chat`
- **Body**: `{ prompt: string }`
- **Response**: `{ response: string }`
- **Example Prompts**:
  - "Should I invest in crypto?"
  - "Analyze my spending"
  - "How do I save for a house?"

#### Get Financial Insights
- **GET** `/api/ai/insights`
- **Response**: Key insights based on transaction history

#### Get Recommendations
- **GET** `/api/ai/recommendations`
- **Response**: Personalized investment recommendations

#### Analyze Spending
- **GET** `/api/ai/analyze-spending?timeframe=30days`
- **Query**: `timeframe` = '7days' | '30days' | '90days' | 'all'
- **Response**: Spending analysis with tips

#### Analyze Goals
- **GET** `/api/ai/analyze-goals`
- **Response**: Goal progress analysis

### M-Pesa Webhook Endpoints

#### STK Push Callback
- **POST** `/api/mpesa/callback`
- **Headers**: No auth required
- **Body**: M-Pesa callback payload
- **Processing**: Queued for async processing

#### B2C Result Callback
- **POST** `/api/mpesa/b2c-callback`
- **Headers**: No auth required
- **Processing**: Queued for withdrawal confirmation

#### Timeout Handler
- **POST** `/api/mpesa/timeout`
- **Headers**: No auth required
- **Processing**: Handles stale transactions

## Database Schema

### User
```typescript
{
  _id: ObjectId,
  clerkId: string (unique),
  email: string (unique),
  firstName?: string,
  lastName?: string,
  phone?: string,
  kyc: {
    status: 'pending' | 'approved' | 'rejected',
    idNumber?: string,
    idType?: string,
    verifiedAt?: Date
  },
  preferences: {
    currency: string,
    theme: 'light' | 'dark',
    notifications: boolean,
    biometric: boolean
  },
  createdAt: Date,
  updatedAt: Date
}
```

### Wallet
```typescript
{
  _id: ObjectId,
  userId: string (unique),
  balance: number,
  createdAt: Date,
  updatedAt: Date
}
```

### Transaction
```typescript
{
  _id: ObjectId,
  userId: string (indexed),
  type: 'deposit'|'withdraw'|'send'|'receive'|'crypto_buy'|'crypto_sell'|'crypto_swap'|'investment'|'chama_contribution'|'chama_payout',
  amount: number,
  crypto?: string,
  price?: number,
  description?: string,
  status: 'pending'|'completed'|'failed',
  relatedId?: ObjectId,
  date: Date (indexed),
  metadata?: object,
  createdAt: Date,
  updatedAt: Date
}
```

### Chama
```typescript
{
  _id: ObjectId,
  name: string,
  members: string[],
  contributions: [{
    userId: string,
    amount: number,
    date: Date
  }],
  total: number,
  schedule?: {
    frequency: 'weekly'|'monthly',
    dayOfWeek?: number,
    dayOfMonth?: number,
    nextPayout?: Date
  },
  createdAt: Date,
  updatedAt: Date
}
```

## Job Queues

Jobs are processed asynchronously using Bull/Redis:

### Wallet Queue
- Deposit processing
- Withdrawal confirmation
- Balance updates

### Chama Queue
- Monthly/weekly payouts
- Member notifications
- Contribution tracking

### Webhook Queue
- M-Pesa callbacks
- Stripe events
- Payment confirmations (retry logic: 3 attempts with exponential backoff)

### Reconciliation Queue
- Daily balance verification
- Stale pending transaction handling
- Wallet-transaction consistency checks

**Runs**: Daily at 2 AM UTC automatically

## Authentication

### Clerk Integration

The backend verifies Clerk tokens on all protected endpoints:

1. Client sends Bearer token in Authorization header
2. Middleware calls `clerkClient.verifyToken(token)`
3. Token contains user's `sub` (userId) claim
4. `req.auth.userId` available in all protected routes

### Token Storage (Frontend)

Frontend stores token using `expo-secure-store` and includes in all API calls:

```typescript
// Frontend (already implemented)
const token = await getToken(); // From Clerk
config.headers.Authorization = `Bearer ${token}`;
```

## Error Handling

All errors follow consistent JSON format:

```json
{
  "error": {
    "message": "User-friendly error message",
    "code": "ERROR_CODE",
    "details": {},
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

### Common Error Codes

- `VALIDATION_ERROR`: 400 - Invalid request data
- `INVALID_TOKEN`: 401 - Token verification failed
- `TOKEN_EXPIRED`: 401 - Token expired
- `UNAUTHORIZED`: 403 - User doesn't have permission
- `NOT_FOUND`: 404 - Resource not found
- `DUPLICATE_KEY`: 409 - Duplicate record
- `RATE_LIMIT_EXCEEDED`: 429 - Too many requests
- `INTERNAL_ERROR`: 500 - Server error

## Rate Limits

- **General API**: 100 requests/15 minutes
- **Auth Endpoints**: 5 requests/15 minutes
- **Payment Endpoints**: 10 requests/hour
- **Transaction Endpoints**: 20 requests/minute

Disable in development mode by setting `NODE_ENV=development`.

## Monitoring & Logging

Logs are output to console with timestamp and level:

```
[2024-01-15T10:30:00.000Z] INFO: User authenticated
[2024-01-15T10:30:01.000Z] ERROR: MongoDB connection failed
```

Set `LOG_LEVEL` env var: `error`, `warn`, `info`, `debug`

## Deployment Checklist

- [ ] Update `.env` with production values
- [ ] Set `NODE_ENV=production`
- [ ] Configure MongoDB Atlas/cloud instance
- [ ] Setup Redis cloud (or self-hosted)
- [ ] Configure Stripe webhook URLs
- [ ] Configure M-Pesa callback URLs
- [ ] Set Clerk production keys
- [ ] Enable HTTPS (required by Stripe/M-Pesa)
- [ ] Setup monitoring/logging
- [ ] Test all payment flows
- [ ] Configure email notifications
- [ ] Setup automated backups
- [ ] Document API for frontend team

## Development

### Code Structure

```
src/
├── config/          # Configuration files
│   ├── db.ts       # MongoDB connection
│   ├── env.ts      # Environment variables
│   └── logger.ts   # Logging configuration
├── middleware/      # Express middleware
│   ├── auth.middleware.ts       # Clerk token verification
│   ├── error.middleware.ts      # Error handling
│   └── rateLimit.middleware.ts  # Rate limiting
├── models/         # Mongoose schemas
├── controllers/    # Route handlers
├── routes/        # Express route definitions
├── services/      # Business logic
│   ├── ai.service.ts           # OpenAI integration
│   ├── cryptomarket.service.ts # CoinMarketCap integration
│   ├── mpesa.service.ts        # M-Pesa integration
│   ├── stripe.service.ts       # Stripe integration
│   └── smartcontract.service.ts # Blockchain operations
├── jobs/          # Background job workers
│   ├── queue.ts
│   ├── chama-payout-worker.ts
│   ├── mpesa-webhook-worker.ts
│   └── reconcile-worker.ts
├── types/         # TypeScript types
└── utils/         # Utility functions
```

### Adding New Endpoints

1. Create controller function in `controllers/`
2. Add route in `routes/`
3. Add to `server.js` route registration
4. Test with Postman/curl
5. Update this documentation

### Testing

```bash
# Run tests
npm test

# Linting
npm run lint

# Format code
npm run format
```

## Support & Troubleshooting

### MongoDB Connection Issues
- Verify connection string format
- Check IP whitelist in MongoDB Atlas
- Ensure credentials are correct
- Check network connectivity

### M-Pesa Integration
- Use sandbox credentials for testing
- Verify phone numbers include country code (e.g., 254712345678)
- Check callback URLs are publicly accessible
- Review M-Pesa documentation for production setup

### Stripe Issues
- Use test keys for development
- Verify webhook endpoint is reachable
- Check signing secret matches webhook configuration
- Monitor Stripe dashboard for failed webhooks

### Performance
- Add database indexes as needed
- Monitor Redis queue size
- Implement caching for price data
- Use connection pooling (MongoDB)

## License

MIT

## Contact

For questions or issues, contact the Branes development team.

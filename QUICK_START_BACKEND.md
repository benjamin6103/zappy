# Branes Backend - Quick Start Guide

Get the backend running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- npm or yarn
- Terminal/Command line access

## Step 1: Install Dependencies (2 min)

```bash
cd backend
npm install
```

## Step 2: Create .env File (1 min)

Copy `.env.example` or create `.env` with minimum configuration:

```env
# Minimal setup for local development
PORT=3000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/branes
REDIS_URL=redis://localhost:6379
CLERK_SECRET_KEY=test_key
STRIPE_SECRET_KEY=sk_test_key
MPESA_CONSUMER_KEY=test
MPESA_CONSUMER_SECRET=test
MPESA_PASSKEY=test
OPENAI_API_KEY=test
LOG_LEVEL=info
BASE_URL=http://localhost:3000
FRONTEND_URL=exp://localhost:8081
```

## Step 3: Start MongoDB (Local Option)

### Option A: Using MongoDB Atlas (Cloud)
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account
3. Create cluster
4. Create database user
5. Get connection string
6. Update `MONGO_URI` in .env

### Option B: Using Local MongoDB
```bash
# Mac (via Homebrew)
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# Linux (Ubuntu)
sudo apt-get install -y mongodb

# Windows
# Download from https://www.mongodb.com/try/download/community
```

Or use Docker:
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

## Step 4: Start Redis (Optional but Recommended)

### Option A: Local Redis
```bash
# Mac
brew install redis
redis-server

# Linux
apt-get install redis-server
redis-server

# Docker
docker run -d -p 6379:6379 --name redis redis:latest
```

### Option B: Redis Cloud
1. Go to https://redis.com/try-free/
2. Create cluster
3. Copy connection string
4. Update `REDIS_URL` in .env

## Step 5: Start Backend Server (1 min)

```bash
npm run dev
```

You should see:
```
[timestamp] INFO: ✓ Branes Backend running on port 3000
[timestamp] INFO: Environment: development
[timestamp] INFO: ✓ MongoDB connected successfully
```

## Test It Works

### Test Health Endpoint
```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### Test API Endpoint (requires Clerk token)

Get a test token from Clerk dashboard, then:
```bash
curl -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
  http://localhost:3000/api/wallet/balance
```

## Common Commands

```bash
# Development with hot-reload
npm run dev

# Production build
npm run build

# Run production build
npm start

# Check TypeScript errors
npm run build

# Lint code
npm run lint

# Format code
npm run format
```

## Getting API Keys (For Full Integration)

### Clerk (Authentication)
1. https://dashboard.clerk.com
2. Create app
3. Copy `CLERK_SECRET_KEY` and `CLERK_PUBLISHABLE_KEY`

### Stripe (Payments)
1. https://dashboard.stripe.com
2. Get test keys
3. Copy `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY`

### M-Pesa (Kenya Payments)
1. https://developer.safaricom.co.ke
2. Register for M-Pesa API
3. Copy consumer key and secret
4. Get passkey

### OpenAI (AI)
1. https://platform.openai.com/account/api-keys
2. Create API key
3. Copy to `OPENAI_API_KEY`

### CoinMarketCap (Crypto Prices)
1. https://coinmarketcap.com/api
2. Create API key
3. Copy to `COINMARKETCAP_API_KEY`

## Frontend Connection

Backend is now running! Connect frontend by setting:

In `frontend/.env`:
```
EXPO_PUBLIC_API_URL=http://localhost:3000/api
```

Then in `frontend/`, run:
```bash
npm run dev
# or
npx expo start
```

## Troubleshooting

### "Cannot connect to MongoDB"
- ✅ Check MongoDB is running: `mongosh` (or `mongo` for older versions)
- ✅ Verify connection string in .env
- ✅ Check username/password if using Atlas
- ✅ Check IP whitelist if using Atlas

### "Cannot connect to Redis"
- ✅ Check Redis is running: `redis-cli ping` (should say PONG)
- ✅ Update `REDIS_URL` if using Redis Cloud
- ✅ Background jobs will queue and process even if Redis unavailable (slower)

### "Invalid Clerk token"
- ✅ Generate fresh token from Clerk dashboard
- ✅ Check `CLERK_SECRET_KEY` in backend .env matches
- ✅ Verify token hasn't expired

### "Port 3000 already in use"
```bash
# Kill process on port 3000
lsof -i :3000  # Find process ID
kill -9 <PID>

# Or use different port
PORT=3001 npm run dev
```

### "TypeScript errors"
```bash
npm run build  # See all errors
npm run lint   # Check linting
```

## File Structure

```
backend/
├── server.js              # Main app (start here to understand flow)
├── package.json           # Dependencies
├── .env                   # Configuration (don't commit!)
├── tsconfig.json          # TypeScript config
├── src/
│   ├── config/           # Configuration files
│   ├── middleware/       # Express middleware
│   ├── models/           # Database schemas
│   ├── controllers/      # Route handlers
│   ├── routes/           # API routes
│   ├── services/         # Business logic
│   ├── jobs/             # Background jobs
│   ├── types/            # TypeScript types
│   └── utils/            # Helper functions
└── docs/                 # Documentation
```

## Next: Testing Endpoints

Use Postman or curl to test:

### Wallet
```bash
curl http://localhost:3000/api/wallet/balance \
  -H "Authorization: Bearer TOKEN"
```

### Crypto Prices (no auth needed)
```bash
curl "http://localhost:3000/api/crypto/prices?symbols=BTC,ETH"
```

### AI Chat
```bash
curl -X POST http://localhost:3000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"prompt":"What is crypto?"}'
```

## Database & Job Monitoring

### MongoDB
```bash
# Connect to MongoDB
mongosh
use branes
db.wallets.find()
db.transactions.find()
```

### Redis/Job Queues
```bash
# Connect to Redis
redis-cli
# Check queue status
KEYS bull:*
LLEN bull:wallet-operations:*
```

## Production Deployment

When ready to deploy:

1. Follow PRODUCTION_CHECKLIST.md
2. Use real API keys (not test keys)
3. Set `NODE_ENV=production`
4. Deploy to: Heroku, DigitalOcean, AWS, Railway, etc.

See PRODUCTION_CHECKLIST.md for complete guide.

## Documentation

- **README.md** - Full API documentation
- **INTEGRATION_GUIDE.md** - Frontend-backend integration
- **PRODUCTION_CHECKLIST.md** - Deployment guide
- **BACKEND_IMPLEMENTATION_SUMMARY.md** - What was built

## Support

- Check logs: `npm run dev` shows all output
- Test endpoints with Postman
- Review documentation files
- Check GitHub issues/discussions
- Ask for help in team channels

---

**Backend Status**: ✅ Ready to run  
**Time to First Success**: ~5 minutes  
**Next Step**: Setup API keys and test endpoints  


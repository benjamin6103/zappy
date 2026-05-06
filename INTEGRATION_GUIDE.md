# Frontend-Backend Integration Guide

This document outlines how the frontend connects to and consumes the Branes backend API.

## Architecture Overview

```
Frontend (React Native/Expo)
    ↓
API Service Layer (api.ts)
    ↓ (Axios with interceptors)
    ↓
Backend (Node.js/Express)
    ↓
Services (Stripe, M-Pesa, OpenAI, CoinMarketCap)
    ↓
Database (MongoDB)
    ↓
Job Queues (Bull/Redis)
```

## API Service Layer

### Base Configuration

**File**: `frontend/app/services/api.ts`

```typescript
const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api',
  timeout: 10000,
});
```

**Environment Variable** (`.env`):
```
EXPO_PUBLIC_API_URL=http://localhost:3000/api
```

### Authentication Flow

1. User signs in with Clerk (handled by `useAuth` hook)
2. Frontend obtains Clerk token: `const token = await getToken()`
3. All API requests include Bearer token:
   ```typescript
   api.interceptors.request.use(async (config) => {
     const token = await getToken();
     if (token) {
       config.headers.Authorization = `Bearer ${token}`;
     }
     return config;
   });
   ```
4. Backend verifies token with Clerk
5. Request proceeds with `req.auth.userId` populated

### Error Handling

```typescript
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle token expiration
      // Clerk automatically refreshes, but you might redirect to login
    }
    return Promise.reject(error);
  }
);
```

## Frontend Services

### Wallet Service

**File**: `frontend/app/services/api.ts` (hooks in `app/hooks/useWallet.ts`)

**Endpoints Called**:
- `GET /wallet/balance` - Get balance
- `POST /wallet/deposit/stripe` - Initiate Stripe payment
- `POST /wallet/deposit/mpesa` - Initiate M-Pesa STK push
- `POST /wallet/withdraw/mpesa` - Withdraw to M-Pesa

**Example Usage**:
```typescript
const { 
  balance, 
  isBalanceLoading, 
  deposit, 
  isDepositing 
} = useWallet();

// In component
<Text>{balance}</Text>

// Deposit via Stripe
const { data } = await deposit.mutateAsync({ 
  amount: 100, 
  method: 'stripe' 
});
// Use clientSecret with Stripe SDK
```

### Crypto Service

**File**: `frontend/app/services/crypto.ts` (hooks in `app/hooks/useCrypto.ts`)

**Endpoints Called**:
- `GET /crypto/holdings` - Get crypto holdings
- `GET /crypto/prices?symbols=BTC,ETH` - Get prices
- `POST /crypto/trade` - Execute trade
- `GET /crypto/trades` - Trade history
- `GET /crypto/balance/:symbol` - Single symbol balance

**Example Usage**:
```typescript
const { 
  holdings, 
  isHoldingsLoading,
  trade,
  isTrading
} = useCrypto();

// Execute trade
await trade.mutateAsync({
  from: 'BTC',
  to: 'ETH',
  amount: 0.5
});
```

### AI Service

**File**: `frontend/app/services/ai.ts` (hooks in `app/hooks/useAi.ts`)

**Endpoints Called**:
- `POST /ai/chat` - Chat with AI
- `GET /ai/insights` - Get insights
- `GET /ai/recommendations` - Get recommendations
- `GET /ai/analyze-spending` - Analyze spending
- `GET /ai/analyze-goals` - Analyze goals

**Example Usage**:
```typescript
const { 
  chat,
  isChatLoading,
  insights,
  isInsightsLoading
} = useAi();

// Send message
const response = await chat.mutateAsync({ 
  message: 'Should I invest in crypto?' 
});
// response.data.response contains AI response
```

### Chama Service

**File**: `frontend/app/hooks/useChama.ts`

**Endpoints Called**:
- `GET /chamas` - Get chamas
- `POST /chamas` - Create chama
- `POST /chamas/join` - Join chama
- `POST /chamas/:id/contribute` - Contribute

**Example Usage**:
```typescript
const {
  chamas,
  isLoading,
  createChama,
  contributeToChama
} = useChama();

// Create chama
await createChama.mutateAsync({
  name: 'Office Savings',
  frequency: 'monthly'
});
```

## Frontend State Management

### Zustand Stores

All frontend state is managed by Zustand stores synchronized with backend:

1. **authStore** - User identity, token
2. **walletStore** - Balance, transactions
3. **cryptoStore** - Holdings, portfolio
4. **txStore** - Transaction history
5. **settingsStore** - User preferences
6. **uiStore** - Loading states, modals

### React Query Integration

Server state (data from backend) is managed by react-query with:
- **Automatic refetching**: configurable intervals
- **Caching**: reduces API calls
- **Invalidation**: triggered on mutations
- **Error handling**: global error boundary

Example:
```typescript
const { data: balance, isLoading } = useQuery(
  ['wallet', 'balance'], // Key
  () => api.get('/wallet/balance'), // Query function
  { refetchInterval: 30000 } // Auto-refetch every 30s
);
```

## Data Flow Examples

### Deposit Flow (Stripe)

```
1. User enters amount in Wallet Screen
2. Frontend: deposit.mutateAsync({ amount, method: 'stripe' })
3. Frontend API: POST /wallet/deposit/stripe with amount
4. Backend: Calls stripeService.createPaymentIntent()
5. Backend: Returns { clientSecret, paymentIntentId }
6. Frontend: Uses Stripe SDK to complete payment with clientSecret
7. Stripe: Sends payment success to backend webhook
8. Backend: Updates wallet.balance and creates transaction
9. Frontend: refetchQueries(['wallet', 'balance']) triggered automatically
10. UI: Balance updated, success message shown
```

### Trade Flow (Crypto)

```
1. User enters trade params (from, to, amount)
2. Frontend: trade.mutateAsync({ from, to, amount })
3. Frontend API: POST /crypto/trade with params
4. Backend: 
   - Calls cryptoService.validateTrade()
   - Gets prices from CoinMarketCap
   - Calculates output amount
   - Records buy/sell transactions
5. Backend: Returns { from, to, outputAmount }
6. Frontend: queryClient.invalidateQueries(['crypto', 'holdings'])
7. UI: Holdings chart updates with new position
```

### Chat Flow (AI)

```
1. User types message in AI Assistant
2. Frontend: chat.mutateAsync({ message })
3. Frontend API: POST /ai/chat with prompt
4. Backend:
   - Receives message
   - Calls openai.chat.completions.create()
   - Streams response (or returns complete response)
5. Backend: Returns { response: "AI advice..." }
6. Frontend: Shows response in chat UI
7. UI: Message added to chat history (stored locally or backend)
```

## Webhook Handling

### M-Pesa Callbacks

M-Pesa webhooks are NOT called by frontend - they're server-to-server:

```
1. User initiates STK push via frontend
2. User confirms on phone
3. M-Pesa server calls: POST /api/mpesa/callback
4. Backend: Validates callback, queues webhook job
5. Job worker: Updates wallet.balance, creates transaction
6. Frontend: Queries balance again (auto-refresh), sees new balance
```

### Stripe Webhooks

Similarly, Stripe webhooks are server-to-server:

```
1. User completes Stripe payment
2. Stripe server calls: POST /webhook with payment.intent.succeeded event
3. Backend: Verifies signature, updates wallet
4. Frontend: Auto-refetch balance (or wait for next interval)
```

## Rate Limiting Behavior

Frontend should implement:

1. **Debouncing** on rapid requests (search, filters)
2. **Throttling** on scroll/resize events
3. **Request timeout** handling (10s default)
4. **Retry logic** with exponential backoff

```typescript
// Example with react-query retry config
const query = useQuery(
  ['data'],
  fetchFn,
  {
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
  }
);
```

## Testing API Locally

### Start Backend

```bash
cd backend
npm install  # Install dependencies first
npm run dev  # Runs with nodemon
```

Backend will start on http://localhost:3000

### Test Endpoints with Curl

```bash
# Get balance
curl -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
  http://localhost:3000/api/wallet/balance

# Get crypto prices
curl http://localhost:3000/api/crypto/prices?symbols=BTC,ETH

# Chat with AI
curl -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
  -d '{"prompt":"What should I invest in?"}' \
  http://localhost:3000/api/ai/chat
```

### Using Postman

1. Create Environment with variables:
   - `api_url` = http://localhost:3000/api
   - `token` = (Your Clerk test token)
2. Create Collection with requests
3. In each request, use `{{api_url}}/endpoint` and header `Authorization: Bearer {{token}}`

## Troubleshooting

### CORS Errors

**Problem**: Frontend gets CORS error when calling backend

**Solution**: Backend CORS is already configured in `server.js`:
```javascript
cors({
  origin: [env.frontendUrl, 'http://localhost:8081', 'exp://localhost:8081'],
  credentials: true,
})
```

**If still failing**:
- Check `EXPO_PUBLIC_API_URL` is correct
- Check frontend and backend are on same network
- Try with curl first to isolate frontend issue

### 401 Unauthorized

**Problem**: All requests return 401

**Solution**:
1. Verify Clerk token is being sent: check browser DevTools Network tab
2. Check Clerk keys in `.env` are correct
3. Verify token is not expired
4. Check `CLERK_SECRET_KEY` in backend `.env` matches frontend's `CLERK_PUBLISHABLE_KEY` environment

### Data Not Updating

**Problem**: Frontend shows old data after mutation

**Solution**:
- Ensure mutation's `onSuccess` calls `queryClient.invalidateQueries(key)`
- Check react-query devtools (install `@tanstack/react-query-devtools`)
- Verify backend is actually returning new data

### Network Timeouts

**Problem**: Requests timeout frequently

**Solution**:
1. Check backend is running: `curl http://localhost:3000`
2. Check database connection: backend should log "MongoDB connected"
3. Increase timeout in `api.ts`: `timeout: 30000` (30s)
4. Check network latency (use browser DevTools)

## Environment Setup

### Development

**Frontend** (`.env` in `frontend/`):
```
EXPO_PUBLIC_API_URL=http://localhost:3000/api
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key
```

**Backend** (`.env` in `backend/`):
```
PORT=3000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/branes
CLERK_SECRET_KEY=sk_test_your_key
# ... other keys
```

### Production

**Frontend**:
```
EXPO_PUBLIC_API_URL=https://api.branes.app/api
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_your_key
```

**Backend**:
```
PORT=3000
NODE_ENV=production
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/branes
CLERK_SECRET_KEY=sk_live_your_key
# ... other keys (must be production keys)
```

## API Response Consistency

All API responses follow a consistent format:

**Success**:
```json
{
  "data": { /* response data */ },
  "status": "success",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

Or directly return data object without wrapper.

**Error**:
```json
{
  "error": {
    "message": "User-friendly message",
    "code": "ERROR_CODE",
    "details": {},
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

Frontend error handling:
```typescript
try {
  const data = await api.post('/endpoint', payload);
} catch (error) {
  if (error.response?.status === 401) {
    // Handle auth error
  } else if (error.response?.status === 400) {
    // Handle validation error
    const message = error.response.data.error.message;
  }
}
```

## Next Steps

1. Install backend dependencies: `npm install`
2. Configure `.env` with API keys
3. Start backend: `npm run dev`
4. Test endpoints with Postman/curl
5. Test from frontend: run Expo app
6. Monitor backend logs for errors
7. Test payment flows end-to-end


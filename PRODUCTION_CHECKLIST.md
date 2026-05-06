# Backend Production Readiness Checklist

## Infrastructure Setup

### MongoDB

- [ ] Create MongoDB Atlas cluster (production tier)
  - [ ] Enable authentication
  - [ ] Configure IP whitelist (your server IP + 0.0.0.0 for flexibility)
  - [ ] Enable backup/automated snapshots
  - [ ] Set backup retention policy (30 days minimum)
  - [ ] Enable point-in-time recovery
- [ ] Create database user with strong password
- [ ] Update `MONGO_URI` with production credentials
- [ ] Test connection before deployment

### Redis

- [ ] Setup Redis Cloud or self-hosted Redis
  - [ ] Enable persistence (RDB or AOF)
  - [ ] Set up password authentication
  - [ ] Configure eviction policy: `allkeys-lru` (recommended)
  - [ ] Set appropriate memory limit
  - [ ] Enable automatic failover (if using cloud)
- [ ] Update `REDIS_URL` in environment variables
- [ ] Test connection and queue functionality

### Server Hosting

Choose one:
- [ ] **Heroku** (easiest for small projects)
- [ ] **AWS EC2/ECS** (scalable, complex)
- [ ] **DigitalOcean App Platform** (good balance)
- [ ] **Railway/Render** (simple Node.js hosting)
- [ ] **Vercel** (serverless, limited for long-running jobs)

Recommended: DigitalOcean or Heroku for Node.js + MongoDB + Redis integration

## Security

### Secrets Management

- [ ] Never commit `.env` file (add to `.gitignore`)
- [ ] Use strong, random values for all keys:
  ```bash
  # Generate random strings
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- [ ] Rotate secrets quarterly
- [ ] Use environment variable services:
  - Heroku Config Vars
  - AWS Secrets Manager
  - DigitalOcean App Spec
- [ ] Never log sensitive data

### API Keys Setup

#### Clerk (Authentication)
1. Go to https://dashboard.clerk.com
2. Create production instance
3. Copy `CLERK_SECRET_KEY` and `CLERK_PUBLISHABLE_KEY`
4. Add frontend origin URLs in Clerk dashboard

#### Stripe (Payments)
1. Go to https://dashboard.stripe.com
2. Get production API keys (not test)
3. Set `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY`
4. Create webhook endpoint:
   - URL: `https://your-domain.com/api/wallet/webhook`
   - Events: `payment_intent.succeeded`, `payment_intent.payment_failed`
5. Copy webhook signing secret to `STRIPE_WEBHOOK_SECRET`

#### M-Pesa (Kenya Payments)
1. Register at Safaricom Developer Console
2. Get production credentials (switch from sandbox)
3. Update `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`
4. Set `MPESA_ENVIRONMENT=production`
5. Update callback URLs:
   - STK Push: `https://your-domain.com/api/mpesa/callback`
   - B2C: `https://your-domain.com/api/mpesa/b2c-callback`
6. Configure IP whitelist in Safaricom console

#### OpenAI (AI Features)
1. Go to https://platform.openai.com/account/api-keys
2. Create API key for production
3. Set usage limits and alerts
4. Update `OPENAI_API_KEY`

#### CoinMarketCap (Crypto Prices)
1. Register at https://coinmarketcap.com/api
2. Get production API key
3. Set `COINMARKETCAP_API_KEY`

#### Web3 Provider (Blockchain)
1. Choose provider: Alchemy, Infura, QuickNode
2. Create production app/project
3. Get production URL with API key
4. Set `WEB3_PROVIDER_URL`

### HTTPS/SSL

- [ ] Obtain SSL certificate (free via Let's Encrypt)
- [ ] Force HTTPS redirect (all non-HTTPS → HTTPS)
- [ ] Set secure headers:
  ```javascript
  app.use(helmet()); // Already configured
  ```
- [ ] Update `BASE_URL` to use https://
- [ ] Update CORS origins to https://

## Performance Optimization

### Database

- [ ] Create indexes on frequently queried fields:
  ```javascript
  // Already configured in models
  // wallet.userId (unique)
  // transaction.userId (indexed)
  // transaction.date (indexed)
  ```
- [ ] Enable query monitoring/profiling
- [ ] Review slow query logs
- [ ] Optimize N+1 queries (use aggregation pipeline)
- [ ] Archive old transactions (after 2+ years)

### API Response

- [ ] Implement response compression:
  ```javascript
  app.use(compression()); // Add to server.js
  ```
- [ ] Add pagination to list endpoints (limit 100 items max)
- [ ] Cache expensive computations (prices, insights)
- [ ] Use Redis for session/token caching

### Background Jobs

- [ ] Monitor queue sizes regularly
- [ ] Set job timeout (recommended 30 minutes)
- [ ] Monitor failed jobs dashboard
- [ ] Archive completed jobs after 7 days
- [ ] Test job workers with production data

## Monitoring & Logging

### Logging

- [ ] Aggregating logs with:
  - Datadog
  - New Relic
  - Loggly
  - CloudWatch
- [ ] Set appropriate log levels:
  ```
  LOG_LEVEL=warn (production)
  LOG_LEVEL=info (staging)
  ```
- [ ] Monitor error logs dashboard
- [ ] Set up log alerts for CRITICAL errors

### Uptime & Health Checks

- [ ] Monitor endpoint: `GET /health`
- [ ] Setup uptime monitoring:
  - Uptime Robot
  - Datadog
  - New Relic
- [ ] Configure SMS/email alerts for downtime
- [ ] Target: 99.9% uptime

### Metrics

- [ ] Track key metrics:
  - Request latency (p50, p95, p99)
  - Error rate
  - Queue processing time
  - Database connection pool usage
  - API response sizes
- [ ] Set alerts for anomalies

### Error Tracking

- [ ] Setup error tracking with:
  - Sentry
  - Rollbar
  - BugSnag
- [ ] Configure so all uncaught exceptions are logged
- [ ] Setup alerts for new error types
- [ ] Review error trends daily

## Testing & QA

### Automated Tests

- [ ] Unit tests for services
  ```bash
  npm test
  ```
- [ ] Integration tests for API endpoints
- [ ] Load testing with k6 or Artillery
- [ ] End-to-end testing with complete payment flows

### Manual Testing

- [ ] Test all payment flows:
  - [ ] Stripe deposit
  - [ ] M-Pesa deposit
  - [ ] M-Pesa withdrawal
  - [ ] Refund handling
- [ ] Test all cryptocurrency features
- [ ] Test Chama payout scheduling
- [ ] Test error scenarios:
  - [ ] Insufficient balance
  - [ ] Timeout handling
  - [ ] Network errors
  - [ ] Invalid inputs

### Load Testing

```bash
# Install k6 or Artillery
# Create load test script
# Run: k6 run load-test.js
# Monitor response times and error rates
```

## Backup & Disaster Recovery

### Database Backup

- [ ] Enable MongoDB automatic backups
- [ ] Backup retention: 30 days
- [ ] Test restore procedure monthly
- [ ] Document recovery time objective (RTO): < 1 hour
- [ ] Document recovery point objective (RPO): < 15 minutes

### Redis Backup

- [ ] Enable RDB snapshots
- [ ] Backup frequency: hourly
- [ ] Test recovery procedure

### Application Backup

- [ ] Version control all code (GitHub)
- [ ] Document deployment process
- [ ] Keep deployment secrets secure
- [ ] Tag releases with version numbers

## Deployment Process

### Before Deployment

```bash
# 1. Run tests
npm test

# 2. Build TypeScript
npm run build

# 3. Check for lint errors
npm run lint

# 4. Create git tag
git tag v1.0.0
git push origin v1.0.0

# 5. Review deployment checklist
```

### Deployment Options

#### Option 1: Heroku
```bash
# Setup
heroku login
heroku create branes-backend
heroku addons:create heroku-postgresql  # Or MongoDB Atlas
heroku addons:create heroku-redis

# Deploy
git push heroku main

# Verify
heroku logs --tail
```

#### Option 2: DigitalOcean App Platform
1. Push code to GitHub
2. Connect repository in DigitalOcean App Platform
3. Configure environment variables
4. Configure health check: `/health`
5. Deploy

#### Option 3: Manual VM Deployment
```bash
# SSH into server
ssh user@server-ip

# Clone repository
git clone https://github.com/branes/backend.git
cd backend

# Setup
npm install
npm run build

# Configure .env
nano .env

# Run with PM2
npm install -g pm2
pm2 start server.js --name "branes-api"
pm2 save
pm2 startup

# Setup nginx reverse proxy
sudo nano /etc/nginx/sites-available/branes-api
# Configure nginx...

# Enable HTTPS with Let's Encrypt
sudo certbot certonly --webroot -w /var/www/certbot -d api.branes.app
```

### Post-Deployment

- [ ] Verify all endpoints respond correctly
- [ ] Test payment flows with production keys
- [ ] Monitor logs for errors
- [ ] Check response times/latency
- [ ] Verify database backups running
- [ ] Confirm monitoring/alerts working

## Scaling

### Horizontal Scaling

When traffic increases:

- [ ] Run multiple backend instances (load balanced)
- [ ] Use MongoDB replica set (for transactions)
- [ ] Redis cluster (for job queues)
- [ ] Configure load balancer (nginx, HAProxy)
- [ ] Monitor queue depths and worker processes

### Vertical Scaling

- [ ] Increase server CPU/RAM
- [ ] Increase database connection pool
- [ ] Cache frequently accessed data
- [ ] Archive old data to reduce query time

## Maintenance

### Regular Tasks

- **Daily**: Monitor logs, error rates
- **Weekly**: Review performance metrics, queue depths
- **Monthly**: 
  - Security updates (npm audit)
  - Review slow queries
  - Verify backups
  - Check certificate expiration
- **Quarterly**: 
  - Load testing
  - Disaster recovery drill
  - Security audit
  - Rotate API keys

### Updates

```bash
# Check for vulnerabilities
npm audit

# Update dependencies (carefully)
npm update

# Test thoroughly before deploying
npm test
npm run build

# Deploy to staging first
# Then deploy to production
```

## Compliance & Security Standards

### Data Protection

- [ ] Comply with Kenyan data protection laws
- [ ] GDPR compliance if EU customers
- [ ] PCI DSS compliance for payment processing
- [ ] Encrypt sensitive data at rest and in transit

### User Privacy

- [ ] Implement data retention policies
- [ ] Provide user data export functionality
- [ ] Implement user deletion (right to be forgotten)
- [ ] Document privacy policy

### Financial Compliance

- [ ] Maintain transaction audit logs (7+ years)
- [ ] Implement reconciliation procedures
- [ ] Comply with Stripe/M-Pesa requirements
- [ ] Regular security audits

## Incident Response Plan

### Process

1. **Detect**: Alerts trigger
2. **Response**: On-call engineer investigates
3. **Mitigation**: Temporary fix applied
4. **Resolution**: Root cause fixed
5. **Communication**: Users notified
6. **Post-Mortem**: Review and improve

### On-Call Schedule

- [ ] Setup on-call rotation
- [ ] 24/7 coverage for critical systems
- [ ] Escalation procedures
- [ ] Communication templates

### Runbooks

Document procedures for:
- [ ] Database failover
- [ ] Redis recovery
- [ ] Payment system failure
- [ ] DDoS attack
- [ ] Security breach

## Cost Optimization

### Review Monthly

- [ ] Database storage costs (archive old data)
- [ ] API usage costs (CoinMarketCap, OpenAI)
- [ ] Server compute costs (optimize instance size)
- [ ] Bandwidth costs
- [ ] Redis memory usage

### Recommendations

- [ ] Use caching to reduce API calls
- [ ] Batch operations where possible
- [ ] Remove unused features/subscriptions
- [ ] Negotiate volume discounts with providers

## Documentation

- [ ] API documentation (Swagger/OpenAPI)
- [ ] Database schema documentation
- [ ] Deployment runbook
- [ ] Troubleshooting guide
- [ ] Architecture diagram
- [ ] Code comments for complex logic

## Handoff Checklist

Before giving to another team:

- [ ] All source code documented
- [ ] All secrets documented (separately, securely)
- [ ] All procedures documented
- [ ] Access credentials secured/rotated
- [ ] Monitoring set up
- [ ] Alerting configured
- [ ] Backup procedures verified
- [ ] Incident response plan ready
- [ ] Training completed

---

**Last Updated**: January 2024
**Status**: Ready for Production Deployment

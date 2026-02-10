# Monitoring & Alerting Setup Guide

**Application**: HarcamaTakip (Expense Tracking App)
**Last Updated**: February 10, 2026
**Priority**: Recommended for Production

---

## 📋 Overview

This guide covers setting up monitoring and alerting for HarcamaTakip. Monitoring helps you:
- ✅ Detect downtime immediately
- ✅ Track errors and exceptions
- ✅ Monitor performance
- ✅ Get alerts when things go wrong
- ✅ Understand user experience

---

## 🎯 Recommended Monitoring Stack (All Free Tier)

| Service | Purpose | Cost | Setup Time |
|---------|---------|------|------------|
| **UptimeRobot** | Uptime monitoring | Free | 5 minutes |
| **Sentry** | Error tracking | Free (5k events/month) | 10 minutes |
| **Vercel Analytics** | Performance (if on Vercel) | Free | Built-in |

**Total Setup Time**: 15-20 minutes
**Total Cost**: $0/month

---

## 1️⃣ UptimeRobot - Uptime Monitoring

**What it does**: Checks if your app is online every 5 minutes

### Setup Steps

**Step 1: Sign up** (2 minutes)
```
https://uptimerobot.com/signUp
```
- Use your email
- Verify email address
- Login to dashboard

**Step 2: Create Monitor** (2 minutes)

1. Click "Add New Monitor"
2. Fill in:
   - **Monitor Type**: HTTP(s)
   - **Friendly Name**: HarcamaTakip Production
   - **URL**: https://your-app.vercel.app
   - **Monitoring Interval**: 5 minutes (free tier)

3. **Advanced Settings**:
   - **HTTP Method**: GET
   - **HTTP Authentication**: None (unless behind basic auth)
   - **Keyword**: (optional) "HarcamaTakip" to verify content loads

4. Click "Create Monitor"

**Step 3: Set up Alerts** (1 minute)

1. Go to "My Settings" → "Alert Contacts"
2. Add email contact:
   - **Alert Contact Type**: Email
   - **Email to Alert**: your@email.com
   - Save

3. Configure alert types:
   - ✅ When down
   - ✅ When up (recovery)
   - ❌ SSL expiry (if using Let's Encrypt, Certbot handles this)

**Step 4: Test** (1 minute)

Stop your server temporarily and wait 5 minutes - you should get an email alert!

---

### UptimeRobot Dashboard

**What you'll see**:
- Uptime percentage (target: >99.5%)
- Response time graph
- Down events
- SSL certificate expiry

**Mobile App**: Available for iOS/Android

---

## 2️⃣ Sentry - Error Tracking

**What it does**: Captures JavaScript errors, API errors, and provides stack traces

### Setup Steps

**Step 1: Sign up** (2 minutes)
```
https://sentry.io/signup/
```
- Sign up with GitHub (easiest)
- Or use email
- Create organization

**Step 2: Create Project** (1 minute)

1. Click "Create Project"
2. Platform: **React**
3. Project name: `harcamatakip`
4. Team: Default
5. Click "Create Project"

**Step 3: Install Sentry** (3 minutes)

```bash
cd /path/to/HarcamaTakip
npm install --save @sentry/react @sentry/vite-plugin
```

**Step 4: Configure Sentry** (4 minutes)

**Create `src/sentry.ts`**:
```typescript
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "YOUR_SENTRY_DSN_HERE", // Get from Sentry dashboard
  environment: import.meta.env.MODE, // 'development' or 'production'

  // Performance Monitoring
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration({
      maskAllText: true, // Privacy: mask text
      blockAllMedia: true, // Privacy: block images
    }),
  ],

  // Performance monitoring (10% of transactions)
  tracesSampleRate: 0.1,

  // Session Replay (10% of sessions, 100% of errors)
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,

  // Ignore common browser errors
  ignoreErrors: [
    'Non-Error promise rejection captured',
    'ResizeObserver loop limit exceeded',
  ],

  // Only send errors in production
  enabled: import.meta.env.PROD,
});

export default Sentry;
```

**Update `src/main.tsx`**:
```typescript
import './sentry'; // Add at top
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

**Update `vite.config.ts`**:
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { sentryVitePlugin } from "@sentry/vite-plugin";

export default defineConfig({
  plugins: [
    react(),
    sentryVitePlugin({
      org: "your-sentry-org",
      project: "harcamatakip",
      authToken: process.env.SENTRY_AUTH_TOKEN,
    }),
  ],
  // ... rest of config
})
```

**Step 5: Get DSN** (1 minute)

1. Go to Sentry project settings
2. Find "Client Keys (DSN)"
3. Copy DSN (looks like: `https://...@sentry.io/...`)
4. Add to `.env`:
   ```bash
   VITE_SENTRY_DSN=your-dsn-here
   ```

**Step 6: Update `.gitignore`**:
```bash
echo ".sentryclirc" >> .gitignore
```

**Step 7: Test** (1 minute)

Add a test error to your app:
```typescript
// Somewhere in your app (temporary)
throw new Error("Sentry test error!");
```

Build and run the app - error should appear in Sentry dashboard within seconds!

---

### Sentry Features

**Error Tracking**:
- Full stack traces
- User context (IP, browser, OS)
- Breadcrumbs (events leading to error)
- Source maps (see original TypeScript code)

**Performance Monitoring**:
- Page load times
- API response times
- Database query times
- User interactions

**Session Replay**:
- Watch user sessions (with privacy masking)
- See what led to errors
- Reproduce bugs

**Alerts**:
- Email/Slack when new errors occur
- Threshold alerts (e.g., >10 errors/hour)
- Regression alerts (previously resolved errors)

---

## 3️⃣ Vercel Analytics (If Using Vercel)

**What it does**: Tracks Web Vitals, page views, and performance

### Setup Steps

**Step 1: Enable in Vercel Dashboard** (1 minute)

1. Go to your project on Vercel
2. Settings → Analytics
3. Click "Enable Analytics"

**Step 2: Install package** (optional, for custom events):
```bash
npm install @vercel/analytics
```

**Step 3: Add to app**:
```typescript
// src/main.tsx
import { Analytics } from '@vercel/analytics/react';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Analytics />
  </StrictMode>,
)
```

**Done!** Analytics automatically collected.

---

## 📊 Alternative Monitoring Services

### LogRocket (Alternative to Sentry)

**Pros**: Session replay, performance monitoring
**Cons**: More expensive, complex setup
**Cost**: $99/month (14-day free trial)

Not recommended for this app - Sentry free tier is sufficient.

---

### Datadog (Enterprise Option)

**Pros**: Comprehensive monitoring, logs, traces
**Cons**: Expensive, overkill for small apps
**Cost**: $15+/month per host

Only use if you need enterprise features.

---

## 🔔 Alert Configuration

### UptimeRobot Alerts

**Recommended settings**:
```
Down alerts: Email (immediate)
Up alerts: Email (when recovered)
Response time threshold: 5000ms (optional)
```

**Notification channels**:
- Email: your@email.com
- SMS: (optional, costs extra)
- Slack: (optional, requires integration)

---

### Sentry Alerts

**Recommended alerts**:

**1. New Error Alert**:
- Trigger: First time an error is seen
- Action: Email immediately
- Why: Catch new bugs quickly

**2. Threshold Alert**:
- Trigger: >50 errors in 1 hour
- Action: Email immediately
- Why: Catch cascading failures

**3. Regression Alert**:
- Trigger: Previously resolved error returns
- Action: Email
- Why: Catch reintroduced bugs

**Setup**:
1. Project Settings → Alerts
2. Create Alert Rule
3. Configure conditions
4. Add notification channels

---

## 📈 Dashboard Setup

### UptimeRobot Public Status Page (Optional)

**What**: Public page showing uptime status

**Steps**:
1. UptimeRobot → Public Status Pages
2. Create Status Page
3. Add monitors
4. Customize domain (optional): `status.yourdomain.com`
5. Share URL with users

**Benefits**:
- Transparent communication
- Self-service status checks
- Reduced support tickets

---

### Sentry Dashboard

**Key metrics to watch**:
- Error rate (target: <0.1% of requests)
- Crash-free rate (target: >99.9%)
- Affected users (target: 0)
- Response time (target: <2s)

**Custom Dashboard**:
1. Dashboards → Create Dashboard
2. Add widgets:
   - Error rate graph
   - Top errors
   - Affected users
   - Browser breakdown
3. Save and pin to homepage

---

## 🧪 Testing Your Monitoring

### Test UptimeRobot

```bash
# Stop your app temporarily
lsof -ti:4173 | xargs kill -9

# Wait 5 minutes
# You should receive an email alert

# Restart app
node server/index.js

# Wait 5 minutes
# You should receive an "up" alert
```

---

### Test Sentry

**1. Test error capture**:
```typescript
// Add to your app temporarily
import * as Sentry from '@sentry/react';

function TestError() {
  return (
    <button onClick={() => {
      Sentry.captureException(new Error("Test error!"));
    }}>
      Test Sentry
    </button>
  );
}
```

**2. Test performance**:
```typescript
import * as Sentry from '@sentry/react';

const transaction = Sentry.startTransaction({
  name: "test-transaction",
});

// Do some work
setTimeout(() => {
  transaction.finish();
}, 1000);
```

**3. Check Sentry dashboard**:
- Should see errors in Issues
- Should see transactions in Performance

---

## 🔐 Security Considerations

### Don't Log Sensitive Data

**What NOT to send to Sentry**:
- Access codes
- Session tokens
- YNAB API tokens
- Credit card numbers
- Passwords
- PII (names, emails, addresses)

**Sentry already redacts**:
```typescript
Sentry.init({
  beforeSend(event) {
    // Redact sensitive data
    if (event.request) {
      delete event.request.cookies;
      delete event.request.headers['Authorization'];
    }
    return event;
  },
});
```

**Our logger already redacts PII** (`server/logger.js`), so server-side logging is safe.

---

## 📅 Maintenance Schedule

### Daily (Automatic):
- UptimeRobot checks uptime every 5 minutes
- Sentry captures errors continuously

### Weekly:
- [ ] Review Sentry errors
- [ ] Check uptime percentage (target: >99.5%)
- [ ] Review performance metrics

### Monthly:
- [ ] Review alert thresholds
- [ ] Update notification contacts if needed
- [ ] Check Sentry quota usage (free tier: 5k events/month)

### Quarterly:
- [ ] Review monitoring strategy
- [ ] Update alert rules
- [ ] Train team on monitoring tools

---

## 💰 Cost Analysis

### Free Tier Limits

**UptimeRobot**:
- ✅ 50 monitors
- ✅ 5-minute intervals
- ✅ Unlimited alerts
- ✅ Free forever

**Sentry**:
- ✅ 5,000 errors/month
- ✅ 10,000 performance transactions/month
- ✅ 30-day error retention
- ✅ Free for small projects

**Vercel Analytics** (if using Vercel):
- ✅ 100k events/month
- ✅ Free for hobby projects

**Total**: $0/month for typical usage

---

### When to Upgrade

**Upgrade UptimeRobot Pro** ($7/month) if you need:
- 1-minute intervals
- More monitors
- SMS alerts

**Upgrade Sentry Team** ($26/month) if you exceed:
- 5k errors/month
- 10k transactions/month
- Need longer retention (90 days)

---

## 📖 Monitoring Best Practices

### 1. Set Meaningful Alerts

❌ **Bad**: Alert on every error
✅ **Good**: Alert on new errors or error rate spike

### 2. Reduce Noise

- Ignore known, harmless errors
- Group related errors together
- Set appropriate thresholds

### 3. Actionable Alerts

Every alert should answer:
- What went wrong?
- How severe is it?
- What should I do about it?

### 4. Response Procedures

Document what to do when:
- App is down (check Vercel, server, DNS)
- Error rate spike (check Sentry, recent deploys)
- Slow performance (check Vercel analytics, YNAB API)

---

## 🆘 Troubleshooting

### UptimeRobot says "Down" but app works

**Cause**: False positive, network issue

**Fix**:
1. Check URL is correct
2. Check HTTP status (should be 200)
3. Check for redirects
4. Increase timeout threshold

---

### Sentry not capturing errors

**Check**:
1. DSN is correct in `.env`
2. `enabled: true` in Sentry config
3. Rebuild app after config changes
4. Check browser console for Sentry errors
5. Verify Sentry is initialized before error occurs

---

### Too many Sentry events (quota exceeded)

**Solutions**:
1. Increase `tracesSampleRate` to lower value
2. Add more errors to `ignoreErrors` list
3. Filter environments (only production)
4. Upgrade to paid plan if needed

---

## 🎓 Advanced Topics

### Custom Metrics

**Track custom events**:
```typescript
import * as Sentry from '@sentry/react';

// Track feature usage
Sentry.addBreadcrumb({
  category: 'feature',
  message: 'User generated report',
  level: 'info',
});

// Track performance
const span = Sentry.startSpan({ name: 'fetch-transactions' });
// ... do work
span.finish();
```

---

### Slack Integration

**Get Slack notifications**:

1. Sentry → Settings → Integrations
2. Add Slack Integration
3. Connect workspace
4. Configure which alerts go to Slack

---

### PagerDuty (For On-Call)

If you need on-call rotation:

1. Sign up for PagerDuty
2. Integrate with UptimeRobot
3. Set up escalation policies
4. Configure on-call schedules

---

## ✅ Monitoring Checklist

Before going live:

- [ ] UptimeRobot monitor created
- [ ] UptimeRobot email alerts configured
- [ ] UptimeRobot test successful (got alert)
- [ ] Sentry project created
- [ ] Sentry installed and configured
- [ ] Sentry DSN added to `.env`
- [ ] Sentry test error captured successfully
- [ ] Sentry alerts configured (new errors, thresholds)
- [ ] Vercel Analytics enabled (if using Vercel)
- [ ] All monitoring dashboards bookmarked
- [ ] Team has access to all monitoring tools
- [ ] Alert notification contacts are correct

---

## 📞 Getting Help

**UptimeRobot**:
- Documentation: https://uptimerobot.com/help/
- Support: support@uptimerobot.com

**Sentry**:
- Documentation: https://docs.sentry.io/
- Community: https://forum.sentry.io/
- Support: support@sentry.io

**Vercel**:
- Documentation: https://vercel.com/docs/analytics
- Support: https://vercel.com/support

---

## 🎯 Quick Setup Summary

**5-Minute Setup** (Minimum):
1. UptimeRobot monitor for uptime ✅

**15-Minute Setup** (Recommended):
1. UptimeRobot monitor ✅
2. Sentry error tracking ✅

**Full Setup** (20 minutes):
1. UptimeRobot ✅
2. Sentry ✅
3. Vercel Analytics ✅
4. Custom dashboards ✅

---

**Last Updated**: February 10, 2026
**Next Review**: May 10, 2026 (quarterly)

# Production Deployment Guide

**Application**: HarcamaTakip (Expense Tracking App)
**Last Updated**: February 10, 2026

---

## 📋 Pre-Deployment Checklist

Before deploying to production, ensure:

- [ ] All security fixes implemented (Sprint 2 complete)
- [ ] `.env` file is in `.gitignore` (NEVER commit secrets!)
- [ ] Environment variables configured on hosting platform
- [ ] HTTPS/TLS configured (required for production)
- [ ] CORS origins updated for production domain
- [ ] Access code shared securely with authorized users
- [ ] YNAB token tested and working
- [ ] Session secret generated (32+ bytes random)

---

## 🔒 Security Requirements

### HTTPS/TLS (REQUIRED)

**Critical**: This app MUST run on HTTPS in production. Never use HTTP.

**Why?**
- Session cookies require HTTPS (Secure flag)
- YNAB API requires secure connections
- HSTS header forces HTTPS
- Prevents credential theft

**Options**:
1. **Vercel/Netlify**: HTTPS automatic
2. **Custom VPS**: Use Let's Encrypt + nginx
3. **Cloudflare**: Free SSL/TLS

---

## 🚀 Deployment Options

### Option 1: Vercel (Recommended)

**Pros**: Free tier, automatic HTTPS, easy setup
**Time**: 15 minutes

#### Steps:

1. **Install Vercel CLI**:
```bash
npm install -g vercel
```

2. **Login**:
```bash
vercel login
```

3. **Configure build settings** (create `vercel.json`):
```json
{
  "version": 2,
  "builds": [
    {
      "src": "server/index.js",
      "use": "@vercel/node"
    },
    {
      "src": "package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "dist"
      }
    }
  ],
  "routes": [
    { "src": "/api/auth/(.*)", "dest": "server/index.js" },
    { "src": "/api/ynab/(.*)", "dest": "server/index.js" },
    { "src": "/(.*)", "dest": "server/index.js" }
  ]
}
```

4. **Set environment variables in Vercel dashboard**:
```bash
ACCESS_CODE=YourSecureCode2024!
SESSION_SECRET=<your-32-byte-random-hex>
YNAB_ACCESS_TOKEN=<your-ynab-token>
ALLOWED_ORIGINS=https://yourdomain.vercel.app
NODE_ENV=production
```

5. **Deploy**:
```bash
npm run build
vercel --prod
```

6. **Test**:
- Visit your Vercel URL
- Verify HTTPS is working
- Test login with access code
- Check expense tracking works

---

### Option 2: Netlify

**Pros**: Free tier, automatic HTTPS, simple config
**Time**: 15 minutes

#### Steps:

1. **Install Netlify CLI**:
```bash
npm install -g netlify-cli
```

2. **Login**:
```bash
netlify login
```

3. **Configure** (create `netlify.toml`):
```toml
[build]
  command = "npm run build"
  publish = "dist"
  functions = "server"

[[redirects]]
  from = "/api/*"
  to = "/.netlify/functions/:splat"
  status = 200

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

4. **Convert server to Netlify function** (create `server/netlify-wrapper.js`):
```javascript
import { createServer } from './index.js';

export const handler = async (event, context) => {
  // Netlify serverless function wrapper
  const server = createServer();
  return server.handler(event, context);
};
```

5. **Set environment variables** in Netlify dashboard

6. **Deploy**:
```bash
npm run build
netlify deploy --prod
```

---

### Option 3: Custom VPS (Advanced)

**Pros**: Full control, no vendor lock-in
**Cons**: Requires server management skills
**Time**: 1-2 hours

#### Steps:

1. **Provision VPS** (DigitalOcean, AWS, Linode, etc.)

2. **Install Node.js** (v20+):
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

3. **Install nginx**:
```bash
sudo apt update
sudo apt install nginx
```

4. **Configure nginx** (`/etc/nginx/sites-available/harcamatakip`):
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:4173;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

5. **Install Let's Encrypt**:
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

6. **Deploy app**:
```bash
cd /var/www/harcamatakip
git clone <your-repo>
npm install
npm run build
```

7. **Create systemd service** (`/etc/systemd/system/harcamatakip.service`):
```ini
[Unit]
Description=HarcamaTakip Node.js Server
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/harcamatakip
ExecStart=/usr/bin/node server/index.js
Restart=always
Environment=NODE_ENV=production
EnvironmentFile=/var/www/harcamatakip/.env

[Install]
WantedBy=multi-user.target
```

8. **Start service**:
```bash
sudo systemctl enable harcamatakip
sudo systemctl start harcamatakip
sudo systemctl status harcamatakip
```

---

## 🔑 Environment Variables Setup

### Required Variables

All platforms need these environment variables:

```bash
# Authentication
ACCESS_CODE=<choose-strong-code>
SESSION_SECRET=<32-byte-random-hex>

# YNAB API
YNAB_ACCESS_TOKEN=<your-ynab-token>

# CORS (use your production domain)
ALLOWED_ORIGINS=https://yourdomain.com

# Environment
NODE_ENV=production

# Optional: Port (if not using default 4173)
PORT=4173
```

### How to Set Environment Variables

**Vercel**:
```bash
vercel env add ACCESS_CODE production
# Enter value when prompted
```

**Netlify**:
- Dashboard → Site Settings → Environment Variables → Add Variable

**VPS**:
- Create `/var/www/harcamatakip/.env` file
- **IMPORTANT**: `chmod 600 .env` (read-only for owner)
- **NEVER** commit this file

---

## 🔄 Post-Deployment Testing

After deployment, verify everything works:

### 1. HTTPS Check
```bash
curl -I https://yourdomain.com
# Should see: HTTP/2 200
# Should see: strict-transport-security header
```

### 2. Security Headers Check
```bash
curl -I https://yourdomain.com
# Verify presence of:
# - Strict-Transport-Security
# - X-Frame-Options: DENY
# - X-Content-Type-Options: nosniff
# - Content-Security-Policy
```

### 3. Login Test
- Visit `https://yourdomain.com`
- Should redirect to login (if not authenticated)
- Enter access code
- Should login successfully

### 4. YNAB Integration Test
- After login, app should load budgets
- Test expense tracking
- Verify data syncs with YNAB

### 5. CORS Test
- Open browser DevTools → Console
- Should see no CORS errors
- API requests should work

---

## 📊 Monitoring Setup

### Uptime Monitoring (Free)

**UptimeRobot** (https://uptimerobot.com):
1. Sign up (free)
2. Add monitor: `https://yourdomain.com`
3. Set check interval: 5 minutes
4. Add alert email

### Error Tracking (Free Tier)

**Sentry** (https://sentry.io):
1. Sign up
2. Install: `npm install @sentry/node`
3. Add to `server/index.js`:
```javascript
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

---

## 🔐 Security Best Practices

### DO:
- ✅ Use HTTPS everywhere (mandatory)
- ✅ Set strong access code (16+ characters)
- ✅ Rotate YNAB token every 90 days
- ✅ Keep dependencies updated (`npm audit`)
- ✅ Monitor error logs regularly
- ✅ Backup `.env` file securely (password manager)

### DON'T:
- ❌ NEVER commit `.env` to git
- ❌ NEVER share access code publicly
- ❌ NEVER run on HTTP in production
- ❌ NEVER expose YNAB token to client
- ❌ NEVER skip security updates

---

## 🆘 Troubleshooting

### Issue: 502 Bad Gateway

**Cause**: Node.js server not running

**Fix**:
```bash
# VPS
sudo systemctl restart harcamatakip
sudo systemctl status harcamatakip

# Vercel/Netlify
Check deployment logs in dashboard
```

### Issue: "Authentication required" error

**Cause**: Environment variables not set

**Fix**:
- Verify `ACCESS_CODE` and `SESSION_SECRET` are set
- Check hosting platform's environment variables
- Redeploy after setting variables

### Issue: CORS errors

**Cause**: `ALLOWED_ORIGINS` incorrect

**Fix**:
```bash
# Update environment variable to your actual domain
ALLOWED_ORIGINS=https://youractual domain.com

# Redeploy
```

### Issue: YNAB API not working

**Cause**: Invalid or expired token

**Fix**:
1. Generate new token: https://app.ynab.com/settings/developer
2. Update `YNAB_ACCESS_TOKEN` environment variable
3. Redeploy

---

## 📅 Maintenance Schedule

### Weekly:
- [ ] Check uptime monitor (should be 99%+)
- [ ] Review error logs in Sentry

### Monthly:
- [ ] Run `npm audit` and fix vulnerabilities
- [ ] Update dependencies: `npm update`
- [ ] Review access logs for suspicious activity

### Quarterly (Every 90 days):
- [ ] Rotate YNAB token (see SECRETS_ROTATION.md)
- [ ] Review and update access code
- [ ] Backup environment variables

---

## 🎯 Next Steps After Deployment

1. **Share access code** with authorized users (3 users)
2. **Bookmark production URL** for easy access
3. **Set up monitoring** (UptimeRobot + Sentry)
4. **Test with all users** to verify everything works
5. **Schedule first token rotation** (90 days from now)

---

## 💡 Tips for Success

1. **Test locally first**: Always test changes locally before deploying
2. **Use staging environment**: Consider a staging deployment for testing
3. **Document changes**: Keep notes on configuration changes
4. **Backup regularly**: Save environment variables in password manager
5. **Monitor actively**: Check uptime/errors weekly

---

**Questions?** Review troubleshooting section or check deployment platform docs.

**Security Concerns?** See `SECRETS_ROTATION.md` for token management procedures.

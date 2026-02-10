# TLS/HTTPS Configuration Guide

**Application**: HarcamaTakip (Expense Tracking App)
**Last Updated**: February 10, 2026
**Security Level**: Critical

---

## 📋 Overview

This guide covers HTTPS/TLS configuration for HarcamaTakip in production. HTTPS is **MANDATORY** for production - never run HTTP in production.

**Why HTTPS is Required:**
- ✅ Session cookies require Secure flag (HTTPS only)
- ✅ YNAB API requires secure connections
- ✅ HSTS header enforces HTTPS
- ✅ Prevents credential theft and man-in-the-middle attacks
- ✅ Required for PWA installation
- ✅ Better SEO rankings

---

## 🚀 Quick Start by Platform

### Vercel (Recommended - Automatic HTTPS)

**Setup Time**: 0 minutes (automatic)

Vercel provides automatic HTTPS for all deployments:

✅ **Free SSL certificates** (Let's Encrypt)
✅ **Automatic renewal** (no manual work)
✅ **Custom domains supported**
✅ **TLS 1.3 enabled by default**

**Steps:**
1. Deploy to Vercel (see `PRODUCTION_DEPLOYMENT.md`)
2. HTTPS automatically enabled
3. Custom domain: Add in Vercel dashboard
4. **That's it!** Nothing else needed

**Verification:**
```bash
curl -I https://your-app.vercel.app
# Should see: strict-transport-security header
```

---

### Netlify (Automatic HTTPS)

**Setup Time**: 0 minutes (automatic)

Netlify also provides automatic HTTPS:

✅ **Free SSL certificates** (Let's Encrypt)
✅ **Automatic renewal**
✅ **Custom domains supported**
✅ **TLS 1.3 enabled**

**Steps:**
1. Deploy to Netlify
2. HTTPS automatically enabled
3. Custom domain: Add in Netlify dashboard
4. **Done!**

---

### Custom VPS/Server (Manual Setup)

**Setup Time**: 30-60 minutes
**Prerequisites**: Domain name, VPS with public IP

#### Option A: Cloudflare (Easiest for VPS)

**Setup Time**: 15 minutes
**Cost**: Free

**Why Cloudflare:**
- Free SSL/TLS certificates
- Automatic renewal
- DDoS protection
- CDN included
- Easy setup

**Steps:**

1. **Sign up for Cloudflare** (free tier):
   ```
   https://cloudflare.com
   ```

2. **Add your domain**:
   - Enter your domain name
   - Follow DNS migration wizard
   - Update nameservers at domain registrar

3. **Configure SSL/TLS**:
   - Go to SSL/TLS → Overview
   - Set mode to "Full (strict)" or "Flexible"
   - Certificate automatically issued

4. **Enable security features**:
   - SSL/TLS → Edge Certificates → Always Use HTTPS: ON
   - SSL/TLS → Edge Certificates → Automatic HTTPS Rewrites: ON
   - SSL/TLS → Edge Certificates → Minimum TLS Version: 1.2

5. **Configure origin server**:
   - Your Node.js app runs on HTTP (port 4173)
   - Cloudflare handles HTTPS externally
   - No server-side TLS config needed!

6. **Point DNS to your VPS**:
   - DNS → Add A record
   - Name: @ (or www)
   - IPv4 address: Your VPS IP
   - Proxy status: Proxied (orange cloud)

**Test:**
```bash
curl -I https://yourdomain.com
# Should see: cf-ray header (Cloudflare)
```

---

#### Option B: Let's Encrypt with Certbot

**Setup Time**: 30-45 minutes
**Cost**: Free

**Prerequisites:**
- Domain name pointing to your VPS
- Ubuntu/Debian server
- nginx or Apache

**Steps:**

1. **Install nginx** (if not installed):
   ```bash
   sudo apt update
   sudo apt install nginx
   ```

2. **Install Certbot**:
   ```bash
   sudo apt install certbot python3-certbot-nginx
   ```

3. **Configure nginx** (before HTTPS):
   ```nginx
   # /etc/nginx/sites-available/harcamatakip
   server {
       listen 80;
       server_name yourdomain.com www.yourdomain.com;

       location / {
           proxy_pass http://localhost:4173;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

4. **Enable site**:
   ```bash
   sudo ln -s /etc/nginx/sites-available/harcamatakip /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

5. **Obtain SSL certificate**:
   ```bash
   sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
   ```

   Follow prompts:
   - Enter email address
   - Agree to terms
   - Choose: Redirect HTTP to HTTPS (option 2)

6. **Verify certificate**:
   ```bash
   sudo certbot certificates
   ```

7. **Test auto-renewal**:
   ```bash
   sudo certbot renew --dry-run
   ```

**Result**: nginx config automatically updated with SSL:
```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # ... rest of config
}
```

---

## 🔒 TLS Best Practices

### Minimum Requirements

| Setting | Value | Why |
|---------|-------|-----|
| **TLS Version** | 1.2+ (prefer 1.3) | Security |
| **Certificate Type** | RSA 2048-bit or ECC 256-bit | Strong encryption |
| **HSTS** | max-age=31536000 | Force HTTPS |
| **Certificate Validation** | Domain validated (DV) | Trust |

### Recommended nginx TLS Config

```nginx
# Strong TLS configuration
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ciphers 'ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384';
ssl_prefer_server_ciphers off;

# HSTS (preload optional)
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;

# OCSP Stapling
ssl_stapling on;
ssl_stapling_verify on;
ssl_trusted_certificate /etc/letsencrypt/live/yourdomain.com/chain.pem;

# Session cache
ssl_session_cache shared:SSL:10m;
ssl_session_timeout 10m;

# Diffie-Hellman parameters
ssl_dhparam /etc/nginx/dhparam.pem;
```

Generate DH parameters:
```bash
sudo openssl dhparam -out /etc/nginx/dhparam.pem 2048
```

---

## 🔄 Certificate Renewal

### Automatic Renewal (Recommended)

**Vercel/Netlify**: Automatic, no action needed ✅

**Cloudflare**: Automatic, no action needed ✅

**Let's Encrypt/Certbot**: Auto-renewal via systemd timer

**Check renewal timer**:
```bash
sudo systemctl status certbot.timer
```

**Manual renewal** (if needed):
```bash
sudo certbot renew
sudo systemctl reload nginx
```

**Certbot renewal runs twice daily automatically!**

---

### Certificate Expiry Monitoring

**Set up alerts** 30 days before expiry:

**Option 1: Monitoring service** (recommended)
- SSL Labs: https://ssllabs.com/ssltest/
- UptimeRobot: Monitors SSL expiry (free)

**Option 2: Manual check**:
```bash
# Check certificate expiry date
echo | openssl s_client -servername yourdomain.com -connect yourdomain.com:443 2>/dev/null | openssl x509 -noout -dates
```

**Option 3: Certbot check**:
```bash
sudo certbot certificates
```

---

## 🧪 Testing HTTPS Configuration

### SSL Labs Test

**Best test available** - Grade your SSL config:

```
https://www.ssllabs.com/ssltest/analyze.html?d=yourdomain.com
```

**Target Grade**: A or A+

**What it checks:**
- Certificate validity
- Protocol support (TLS versions)
- Cipher strength
- Vulnerabilities (Heartbleed, POODLE, etc.)
- HSTS, HPKP headers

---

### Manual Tests

**1. Check HTTPS is enabled**:
```bash
curl -I https://yourdomain.com
# Should return: 200 OK
```

**2. Check HTTP redirects to HTTPS**:
```bash
curl -I http://yourdomain.com
# Should return: 301 or 302 redirect to https://
```

**3. Check HSTS header**:
```bash
curl -I https://yourdomain.com | grep -i strict-transport-security
# Should see: Strict-Transport-Security: max-age=31536000
```

**4. Check TLS version**:
```bash
openssl s_client -connect yourdomain.com:443 -tls1_3
# Should connect successfully with TLS 1.3
```

**5. Check certificate chain**:
```bash
openssl s_client -connect yourdomain.com:443 -showcerts
# Should show full certificate chain
```

---

## 🔧 Troubleshooting

### Issue: "Certificate not trusted"

**Cause**: Incomplete certificate chain

**Fix**:
```bash
# Certbot - use fullchain.pem, not cert.pem
ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;

# Verify chain
openssl verify -CAfile /etc/letsencrypt/live/yourdomain.com/chain.pem \
  /etc/letsencrypt/live/yourdomain.com/cert.pem
```

---

### Issue: "ERR_CERT_AUTHORITY_INVALID"

**Cause**: Self-signed certificate in production

**Fix**: Use Let's Encrypt or Cloudflare (free, trusted certificates)

**Never use self-signed certificates in production!**

---

### Issue: Mixed content warnings

**Cause**: Loading HTTP resources on HTTPS page

**Fix**: Update all resources to HTTPS:
```javascript
// Bad
<script src="http://example.com/script.js"></script>

// Good
<script src="https://example.com/script.js"></script>

// Better (protocol-relative)
<script src="//example.com/script.js"></script>
```

---

### Issue: Certificate expired

**Cause**: Auto-renewal failed

**Fix**:
```bash
# Check renewal timer
sudo systemctl status certbot.timer

# Force renewal
sudo certbot renew --force-renewal

# Reload nginx
sudo systemctl reload nginx
```

**Check logs**:
```bash
sudo journalctl -u certbot
```

---

## 📅 Maintenance Schedule

### Weekly:
- [ ] Check SSL Labs grade (should be A+)
- [ ] Verify HTTPS is working
- [ ] Check for mixed content warnings

### Monthly:
- [ ] Review certificate expiry (should be >60 days)
- [ ] Check renewal timer status
- [ ] Update nginx if security patches available

### Quarterly:
- [ ] Review TLS configuration
- [ ] Update cipher suites if needed
- [ ] Check for new TLS vulnerabilities

---

## 🎓 Advanced Topics

### HTTP/2 and HTTP/3

**HTTP/2** (recommended):
```nginx
listen 443 ssl http2;
```

**HTTP/3** (QUIC):
```nginx
listen 443 quic reuseport;
listen 443 ssl http2;

add_header Alt-Svc 'h3=":443"; ma=86400';
```

---

### Certificate Pinning

**Not recommended** for most apps (high risk of lockout).

If needed:
```nginx
add_header Public-Key-Pins 'pin-sha256="base64+primary=="; pin-sha256="base64+backup=="; max-age=5184000; includeSubDomains';
```

---

### Custom SSL Certificates

If you have a purchased certificate:

**nginx**:
```nginx
ssl_certificate /path/to/your/certificate.crt;
ssl_certificate_key /path/to/your/private.key;
```

**Verify**:
```bash
openssl x509 -in certificate.crt -text -noout
```

---

## 📖 Additional Resources

**SSL/TLS Documentation**:
- Mozilla SSL Configuration Generator: https://ssl-config.mozilla.org/
- OWASP TLS Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Protection_Cheat_Sheet.html
- Let's Encrypt: https://letsencrypt.org/docs/

**Testing Tools**:
- SSL Labs: https://www.ssllabs.com/ssltest/
- Security Headers: https://securityheaders.com/
- Hardenize: https://www.hardenize.com/

**Certificate Authorities**:
- Let's Encrypt (free): https://letsencrypt.org/
- Cloudflare (free): https://www.cloudflare.com/ssl/
- DigiCert (paid): https://www.digicert.com/

---

## ✅ Pre-Deployment Checklist

Before going live:

- [ ] HTTPS enabled on all domains
- [ ] HTTP redirects to HTTPS (301)
- [ ] HSTS header present (max-age=31536000)
- [ ] Certificate is valid and trusted
- [ ] Certificate expiry >60 days
- [ ] TLS 1.2+ enabled
- [ ] TLS 1.0/1.1 disabled
- [ ] Auto-renewal configured
- [ ] SSL Labs grade: A or A+
- [ ] No mixed content warnings
- [ ] Monitoring/alerts set up

---

## 🎯 Platform-Specific Summary

| Platform | HTTPS Setup | Certificate Renewal | TLS Config | Difficulty |
|----------|-------------|---------------------|------------|------------|
| **Vercel** | Automatic | Automatic | Automatic (TLS 1.3) | ⭐ Easy |
| **Netlify** | Automatic | Automatic | Automatic (TLS 1.3) | ⭐ Easy |
| **Cloudflare** | 15 min | Automatic | Configurable | ⭐⭐ Medium |
| **Let's Encrypt** | 30-45 min | Automatic | Manual config | ⭐⭐⭐ Advanced |
| **Custom Cert** | 1-2 hours | Manual | Manual config | ⭐⭐⭐⭐ Expert |

**Recommendation**: Use Vercel or Netlify for automatic HTTPS.

---

## 🆘 Getting Help

**Certificate issues**: Check Let's Encrypt community forum
**nginx issues**: Check nginx documentation
**Cloudflare issues**: Check Cloudflare support
**Vercel/Netlify**: Check platform documentation

---

**Last Updated**: February 10, 2026
**Next Review**: May 10, 2026 (quarterly)

# Secrets Rotation & Recovery Guide

**Application**: HarcamaTakip (Expense Tracking App)
**Last Updated**: February 10, 2026
**Security Level**: Critical

---

## 📋 Overview

This guide covers:
1. **When to rotate** secrets (scheduled & emergency)
2. **How to rotate** each secret type
3. **Recovery procedures** if secrets are compromised
4. **Prevention best practices**

---

## 🔑 Secrets Inventory

### Critical Secrets

| Secret | Location | Rotation Schedule | Impact if Leaked |
|--------|----------|-------------------|------------------|
| YNAB_ACCESS_TOKEN | `.env`, prod env vars | 90 days | Full YNAB account access |
| SESSION_SECRET | `.env`, prod env vars | 180 days (only if `ENABLE_ACCESS_GATE=true`) | Session hijacking risk |
| ACCESS_CODE | `.env`, prod env vars | 180 days (only if `ENABLE_ACCESS_GATE=true`) | Unauthorized app access |

### Less Critical

| Secret | Location | Rotation Schedule | Impact if Leaked |
|--------|----------|-------------------|------------------|
| ALLOWED_ORIGINS | `.env`, prod env vars | As needed | CORS bypass (low risk) |

---

## 📅 Rotation Schedule

### Routine Rotation (No Incident)

**Every 90 days**:
- [ ] Rotate YNAB_ACCESS_TOKEN

**Every 180 days (6 months, only if `ENABLE_ACCESS_GATE=true`)**:
- [ ] Rotate SESSION_SECRET
- [ ] Rotate ACCESS_CODE

**Calendar Reminders**:
Set reminders 7 days before rotation date:
- "Rotate YNAB token in 7 days"
- "Rotate access code in 7 days"

---

### Emergency Rotation (Incident)

**Rotate IMMEDIATELY if**:
- ✅ `.env` file accidentally committed to public git repo
- ✅ Suspect unauthorized access to server
- ✅ YNAB token appears in logs/error reports
- ✅ Former team member had access
- ✅ Device stolen/lost with secrets access
- ✅ Suspicious activity in YNAB account

---

## 🔄 Rotation Procedures

### 1. YNAB Access Token

**Frequency**: Every 90 days (or immediately if compromised)
**Impact**: ~5 minutes of downtime during rotation
**Risk**: High (full YNAB account access)

#### Steps:

**1.1 Generate New Token**:
```bash
1. Go to: https://app.ynab.com/settings/developer
2. Click "New Token"
3. Copy the new token immediately
4. Save to password manager
```

**1.2 Update Local Environment**:
```bash
# Edit .env file
vim .env

# Replace old token with new token
YNAB_ACCESS_TOKEN=<new-token-here>

# Save and restart server
lsof -ti:4173 | xargs kill -9
node server/index.js
```

**1.3 Update Production**:

**Vercel**:
```bash
vercel env rm YNAB_ACCESS_TOKEN production
vercel env add YNAB_ACCESS_TOKEN production
# Paste new token when prompted
vercel --prod
```

**Netlify**:
1. Dashboard → Site Settings → Environment Variables
2. Find `YNAB_ACCESS_TOKEN`
3. Click "Edit" → Paste new token → Save
4. Trigger redeploy

**VPS**:
```bash
ssh user@yourserver
cd /var/www/harcamatakip
vim .env
# Update YNAB_ACCESS_TOKEN
sudo systemctl restart harcamatakip
```

**1.4 Revoke Old Token**:
```bash
1. Go to: https://app.ynab.com/settings/developer
2. Find the old token
3. Click "Revoke"
4. Confirm revocation
```

**1.5 Verify**:
```bash
# Test that new token works
curl -H "Authorization: Bearer <new-token>" \
  https://api.ynab.com/v1/budgets

# Should return: {"data":{"budgets":[...]}}
```

**1.6 Document**:
```bash
# Update rotation log
echo "$(date): Rotated YNAB_ACCESS_TOKEN" >> docs/rotation_log.txt
```

---

### 2. Session Secret

**Frequency**: Every 180 days (or immediately if compromised)
**Impact**: All users must login again
**Risk**: Medium (session hijacking)

#### Steps:

**2.1 Generate New Secret**:
```bash
# Generate 32-byte random hex
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Copy output (looks like: a1b2c3d4e5f6...)
```

**2.2 Update Environment**:
```bash
# Local .env
SESSION_SECRET=<new-secret-here>

# Production (same as YNAB token steps above)
# Vercel: vercel env add SESSION_SECRET
# Netlify: Dashboard → Environment Variables
# VPS: vim /var/www/harcamatakip/.env
```

**2.3 Restart Services**:
```bash
# Local
lsof -ti:4173 | xargs kill -9
node server/index.js

# VPS
sudo systemctl restart harcamatakip

# Vercel/Netlify
# Automatic on redeploy
```

**2.4 Notify Users**:
```
Subject: HarcamaTakip - Please Login Again

Hi,

We've updated our security settings. Please login again with your access code.

This is routine maintenance to keep your data secure.

Thanks!
```

**2.5 Verify**:
- Test login works
- Check that old sessions are invalidated
- Verify new sessions work for 30 days

---

### 3. Access Code

**Frequency**: Every 180 days (or immediately if compromised)
**Impact**: All users must use new code
**Risk**: Medium (unauthorized access)

#### Steps:

**3.1 Generate New Code**:
```bash
# Option 1: Memorable but strong
# Example: HarcamaTakip2026Spring!

# Option 2: Random (use password manager)
openssl rand -base64 16

# Choose one and save to password manager
```

**3.2 Update Environment** (same as above procedures)

**3.3 Share with Authorized Users**:
```
⚠️ IMPORTANT: Use secure channels only!

✅ Good:
- In-person conversation
- Encrypted messaging (Signal, WhatsApp)
- Password manager sharing
- Phone call

❌ Bad:
- Email (plain text)
- SMS (not encrypted)
- Slack/Teams public channels
- Social media DMs
```

**3.4 Test New Code**:
1. Logout of app
2. Try old code → should fail
3. Try new code → should work

---

## 🚨 Emergency Response: Secrets Leaked

### If .env Committed to Git

**Severity**: CRITICAL
**Action Required**: Immediate

#### Steps:

**1. Remove from Git History**:
```bash
# Install git-filter-repo
pip3 install git-filter-repo

# Backup your repo first!
cd /path/to/HarcamaTakip
git clone . ../HarcamaTakip-backup

# Remove .env from history
git filter-repo --path .env --invert-paths

# Force push (if already pushed to remote)
git push origin --force --all
```

**2. Rotate ALL Secrets**:
- [ ] YNAB_ACCESS_TOKEN (follow procedure above)
- [ ] SESSION_SECRET (follow procedure above)
- [ ] ACCESS_CODE (follow procedure above)

**3. Revoke Old Tokens**:
- [ ] Revoke old YNAB token immediately
- [ ] Invalidate all existing sessions

**4. Notify Users**:
```
Subject: URGENT: Security Update Required

Hi,

We discovered a security issue that requires immediate action.

Please:
1. Use the new access code (sent separately)
2. Login again to the app
3. Check your YNAB account for unauthorized activity

We've taken steps to secure the system.

Contact me if you have concerns.
```

**5. Monitor**:
- [ ] Watch YNAB account for suspicious transactions
- [ ] Monitor server logs for unauthorized access attempts
- [ ] Check error tracking (Sentry) for anomalies

---

### If Server Compromised

**Severity**: CRITICAL
**Action Required**: Immediate

#### Steps:

**1. Take Server Offline** (if possible):
```bash
# VPS
sudo systemctl stop harcamatakip
sudo systemctl stop nginx

# Vercel/Netlify
# Pause deployments in dashboard
```

**2. Rotate ALL Secrets** (follow procedures above)

**3. Investigate**:
```bash
# Check server logs
sudo journalctl -u harcamatakip --since "24 hours ago"

# Check access logs
sudo tail -100 /var/log/nginx/access.log

# Check for unauthorized file changes
find /var/www -mtime -1 -ls
```

**4. Clean & Redeploy**:
```bash
# Fresh deployment from clean git repo
# Update all environment variables
# Enable stricter access controls
```

**5. Post-Incident**:
- [ ] Document what happened
- [ ] Update security procedures
- [ ] Consider security audit
- [ ] Implement additional monitoring

---

## 🛡️ Prevention Best Practices

### DO:

1. **Use Password Manager**:
   - Store all secrets in 1Password, LastPass, Bitwarden
   - Enable 2FA on password manager
   - Use strong master password

2. **Backup Secrets Securely**:
   - Export from password manager
   - Encrypt backup file
   - Store offline (USB drive in safe)

3. **Limit Access**:
   - Only grant access to those who need it
   - Use principle of least privilege
   - Revoke access when no longer needed

4. **Use .env.example**:
   - Keep `.env.example` updated
   - NEVER put real values in example file
   - Document what each variable does

5. **Regular Audits**:
   - Review who has access quarterly
   - Check git history for accidents
   - Verify `.env` in `.gitignore`

### DON'T:

1. **NEVER**:
   - Commit `.env` to git
   - Send secrets via unencrypted email
   - Share secrets in group chats
   - Store secrets in cloud notes (unencrypted)
   - Screenshot secrets
   - Print secrets

2. **Avoid**:
   - Using same password across services
   - Sharing admin access casually
   - Storing secrets in browser auto-fill
   - Using weak/guessable access codes

---

## 📊 Rotation Tracking

### Rotation Log Template

Create `docs/rotation_log.txt`:

```
# Secrets Rotation Log
# Format: YYYY-MM-DD | Secret Type | Rotated By | Reason

2026-02-10 | YNAB_ACCESS_TOKEN | Initial Setup | First deployment
2026-02-10 | SESSION_SECRET | Initial Setup | First deployment
2026-02-10 | ACCESS_CODE | Initial Setup | First deployment

# Next scheduled rotations:
# 2026-05-11 | YNAB_ACCESS_TOKEN | Routine 90-day
# 2026-08-09 | SESSION_SECRET | Routine 180-day
# 2026-08-09 | ACCESS_CODE | Routine 180-day
```

### Calendar Reminders

Set up recurring calendar events:

**Google Calendar**:
1. Create event: "Rotate YNAB Token"
2. Repeat: Every 90 days
3. Reminder: 7 days before
4. Description: Link to this guide

**Task Manager** (Todoist, Things, etc.):
1. Create recurring task
2. Priority: High
3. Checklist: Link rotation procedure

---

## 🎯 Quick Reference

### Emergency Contact Info

**If you discover a security issue**:
1. Rotate secrets immediately (this guide)
2. Document what happened
3. Notify affected users
4. Review logs for damage

### Rotation Frequency

| Secret | Routine | Emergency |
|--------|---------|-----------|
| YNAB Token | 90 days | Immediate |
| Session Secret | 180 days | Immediate |
| Access Code | 180 days | Immediate |

### Time Estimates

- YNAB token rotation: 5 minutes
- Session secret rotation: 10 minutes (users must re-login)
- Access code rotation: 15 minutes (notify users + test)
- Full emergency rotation: 30-45 minutes

---

## ✅ Post-Rotation Checklist

After rotating any secret:

- [ ] Old secret revoked/invalidated
- [ ] New secret tested and working
- [ ] Production environment updated
- [ ] Users notified (if needed)
- [ ] Rotation logged in docs/rotation_log.txt
- [ ] Next rotation date in calendar
- [ ] Password manager updated
- [ ] Backup of new secrets created

---

**Remember**: Prevention is easier than recovery. Follow the schedule, use strong secrets, and never commit `.env` to git!

**Questions?** Review the production deployment guide or reach out to the team.

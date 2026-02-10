# Authentication Setup Guide

## Overview

The app now requires authentication using a simple access code system. All 3 users share the same access code and stay logged in for 30 days.

## Setup Steps

### 1. Create Environment File

Copy the example environment file:

```bash
cp .env.example .env
```

### 2. Generate Session Secret

Run this command to generate a secure random secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output (it will look like: `a1b2c3d4e5f6...`)

### 3. Configure `.env` File

Edit `.env` and add your values:

```bash
# Access code for login (choose something memorable but secure)
ACCESS_CODE=FamilyExpense2024!

# Session secret (paste the generated secret from step 2)
SESSION_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2

# YNAB token (get from https://app.ynab.com/settings/developer)
YNAB_ACCESS_TOKEN=your-ynab-token-here
```

### 4. Add `.env` to `.gitignore`

Make sure `.env` is in your `.gitignore` file to prevent accidentally committing secrets:

```bash
echo ".env" >> .gitignore
```

### 5. Restart the Server

Stop and restart your development server:

```bash
# Stop the server (Ctrl+C)
# Start it again
npm run dev
```

## User Experience

### First Time Login

1. User opens the app
2. Sees login screen
3. Enters the access code (e.g., "FamilyExpense2024!")
4. Clicks "Login"
5. ✅ Logged in for 30 days

### Subsequent Visits

- User just opens the app - already logged in!
- No need to enter access code again
- Session lasts 30 days

### After 30 Days

- Session expires automatically
- User sees login screen again
- Enters access code once
- ✅ Logged in for another 30 days

## Sharing the Access Code

You can share the access code with your 3 users via:

- Text message
- Email
- In person
- Password manager (1Password, LastPass, etc.)

**Security Tip**: Don't share the access code publicly or in group chats.

## How It Works (Technical)

### Security Features

1. **HTTP-Only Cookies**: Session stored in cookie that JavaScript can't access (XSS protection)
2. **Secure Flag**: Cookie only sent over HTTPS in production (MITM protection)
3. **SameSite=Strict**: Cookie only sent to same domain (CSRF protection)
4. **30-Day Expiration**: Sessions automatically expire after 30 days
5. **Server-Side Validation**: Access code never stored on client

### What Gets Protected

- ✅ `/api/ynab/*` - All YNAB API proxy calls require authentication
- ✅ Session cookies prevent unauthorized access
- ✅ Server-side YNAB token never exposed to client

### What Stays Public

- ✅ Static files (CSS, JS, images)
- ✅ Login page
- ✅ Auth status endpoint (only returns true/false)

## Troubleshooting

### "Authentication required" Error

**Problem**: Getting 401 error when trying to use the app

**Solutions**:
1. Make sure you're logged in (enter access code)
2. Check if session expired (30 days passed)
3. Clear cookies and log in again
4. Check browser console for errors

### Can't Log In

**Problem**: Access code not working

**Solutions**:
1. Check `ACCESS_CODE` in `.env` file
2. Make sure server restarted after changing `.env`
3. Verify no extra spaces in access code
4. Check server logs for errors

### Session Keeps Expiring

**Problem**: Asked to log in too frequently

**Possible Causes**:
1. Cookies being cleared by browser
2. Using incognito/private mode
3. Browser security settings blocking cookies

**Solutions**:
1. Check browser cookie settings
2. Use normal (non-private) browsing mode
3. Add site to cookie whitelist

### Lost Access Code

**Problem**: Can't remember the access code

**Solution**:
1. Check `.env` file on server
2. Or change it to something new in `.env`
3. Share new code with users

## Testing

### Test Login Flow

1. Open app in incognito window (fresh session)
2. Should see login screen
3. Enter wrong code → should show error
4. Enter correct code → should log in
5. Close and reopen app → should stay logged in
6. Check cookies in DevTools → should see `harcama_session` cookie

### Test Protected Routes

1. Without logging in, try to call API:
```bash
curl http://localhost:4173/api/ynab/budgets
```
Should return: `{"error":"Authentication required"}`

2. After logging in, same call should work

### Test Session Expiry

1. Log in
2. In DevTools, find `harcama_session` cookie
3. Delete the cookie
4. Refresh page
5. Should see login screen again

## Security Notes

### For 3-User Personal App

This simple access code system is:
- ✅ **Appropriate** for 3 trusted users (family/friends)
- ✅ **Convenient** - one code to remember
- ✅ **Secure enough** for personal financial data
- ✅ **Easy to share** and manage

### If Scaling to More Users

For 10+ users or public access, consider upgrading to:
- Individual username/password per user
- "Sign in with Apple" or OAuth
- Multi-factor authentication (MFA)
- User management system

## Next Steps

After setup is complete:
1. ✅ Test login with all 3 users
2. ✅ Verify 30-day sessions work
3. ✅ Save access code in password manager
4. ✅ Add .env to .gitignore
5. ✅ Deploy to production with HTTPS

## Questions?

If you run into issues:
1. Check server logs for error messages
2. Check browser console for client errors
3. Verify .env file has all required values
4. Try restarting the server
5. Clear browser cookies and try again

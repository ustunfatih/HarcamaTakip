# Incoming Features

A living document tracking planned features, implementation steps, and future ideas for HarcamaTakip. Updated as features move through design → development → shipped.

---

## Status Legend

| Badge | Meaning |
|---|---|
| `🔜 Up Next` | Designed and ready to build |
| `📋 Planned` | Scoped but not yet started |
| `💡 Idea` | Under consideration, not yet scoped |
| `✅ Shipped` | Done and deployed |

---

## 🔜 Up Next

### 1. iMessage Delivery for Weekly Reports

**Why:** Receiving the weekly spending report as an iMessage is more immediate than email — it surfaces directly in the Messages app alongside regular conversations. The app already has the full delivery infrastructure; it just needs the Mac Mini relay server to bridge Vercel → iMessage.

**How it works:**
```
Vercel Cron (Monday 11:00 AM) → POST /send-report → Mac Mini Relay → osascript → iMessage
```

**Setup Steps:**

#### Step 1 — Create the relay server on Mac Mini
Add a small Express server to the repo (`relay/server.js`). It:
- Listens for `POST /send-report` from Vercel
- Verifies the `Authorization: Bearer {RELAY_AUTH_TOKEN}` header
- Runs an AppleScript command to send the iMessage

The relay server code will be committed to the repo. Run it on the Mac Mini:
```bash
cd relay && npm install && node server.js
```

#### Step 2 — Expose Mac Mini with Cloudflare Tunnel (free)
```bash
# Install on Mac Mini
brew install cloudflared

# Quick one-time tunnel (URL changes on restart)
cloudflared tunnel --url http://localhost:3456

# For a permanent stable URL (recommended):
# 1. cloudflared login
# 2. cloudflared tunnel create harcamatakip-relay
# 3. cloudflared tunnel route dns harcamatakip-relay relay.yourdomain.com
# 4. cloudflared tunnel run harcamatakip-relay
```

#### Step 3 — Add env vars to Vercel
| Variable | Value |
|---|---|
| `RELAY_URL` | Your Cloudflare tunnel URL (e.g. `https://relay.yourdomain.com`) |
| `RELAY_AUTH_TOKEN` | A random secret: `openssl rand -hex 32` |

#### Step 4 — Update `config/users.json`
- Fill in the real phone numbers for Barış and Fatih (currently `+905XXXXXXXXX`)
- Change `deliveryMethod` from `"email"` to `"imessage"` for each user who should receive iMessages
- Email remains as the automatic fallback if iMessage fails

#### Step 5 — Keep Mac Mini awake
Make sure the Mac Mini doesn't sleep and is logged into iMessage:
- **System Settings → Energy → Prevent automatic sleeping when power adapter is connected** ✓
- Messages app open and signed in to iCloud

**Prerequisites:**
- [ ] Mac Mini on macOS, always on, plugged in
- [ ] Signed into iMessage on Mac Mini
- [ ] Cloudflare account (free tier is sufficient)
- [ ] Phone numbers confirmed for all users in `config/users.json`

---

## 📋 Planned

### 2. Local AI via Ollama (Mac Mini)

**Why:** The Mac Mini already runs Ollama with capable models. Using it as a local AI backend means zero API cost, zero rate limits, complete privacy — no spending data ever leaves the house. Useful as a third fallback after Gemini and Groq, or as the primary for users who prefer it.

**How it works:**
```
YapayZekaTab → /api/ai/generate → Ollama HTTP API (via Cloudflare Tunnel)
```
Ollama exposes an OpenAI-compatible API at `http://localhost:11434`. Expose it through the same Cloudflare Tunnel as the iMessage relay (or a separate one).

**What's needed:**
- Cloudflare Tunnel pointing to Mac Mini port `11434`
- New env var: `OLLAMA_URL=https://ollama.yourdomain.com`
- Add Ollama as a third fallback in `api/ai/generate.js` after Groq
- Recommended model: `llama3.2` or `gemma3` (already installed)

**Effort:** Small — the Groq fallback in `api/ai/generate.js` is already OpenAI-compatible; Ollama uses the same format.

---

### 3. PDF Report Export

**Why:** A downloadable PDF of the weekly report is useful for record-keeping, sharing with a partner/accountant, or simply archiving. `pdfmake` is already a dependency.

**How it works:**
- Add a "PDF İndir" button to the Haftalık Bülten card in the Yapay Zeka tab
- Generates a formatted PDF client-side using `pdfmake`
- Alternatively, generate server-side and attach to the weekly email

**What's needed:**
- PDF template mirroring the HTML report layout
- Button in the Bülten card UI
- Optional: attach PDF to weekly email instead of (or alongside) the inline HTML

**Effort:** Medium — layout work for the PDF template.

---

### 4. Budget Limit Alerts

**Why:** Proactive alerts when a category is approaching its monthly budget limit — before the week's report. Rather than discovering an overspend on Monday, users get a warning mid-week.

**How it works:**
- Add a second Vercel Cron that runs mid-week (e.g. Thursday)
- For each user, check categories where projected month-end spend exceeds budget by >80%
- Send a short iMessage or email alert (not a full report — just the at-risk categories)

**What's needed:**
- New cron endpoint: `api/reports/budget-alert.js`
- Threshold configuration in `config/users.json` (e.g. `alertThreshold: 0.8`)
- Short alert message template

**Effort:** Small — reuses existing `fetchBudgetCategories` and delivery infrastructure.

---

### 5. Merchant Name Cleanup / Aliases

**Why:** YNAB merchant names are often raw POS strings: `"MIGROS ALISVERIS HI"`, `"STARBUCKS 0342"`, `"AMAZON.COM*XY3K9"`. The AI analysis and reports use these raw names, which look messy and occasionally confuse the AI.

**How it works:**
- Add a `config/merchant-aliases.json` map: `{ "MIGROS*": "Migros", "STARBUCKS*": "Starbucks" }`
- Apply aliases in `aggregateByCategory()` and `aggregatePayees()` before any display or AI prompt
- Optionally: expose a UI in Settings to manage aliases

**What's needed:**
- `config/merchant-aliases.json` with initial aliases
- Alias resolution step in `reportData.js`
- Optional settings UI

**Effort:** Small for the data layer; medium if a settings UI is added.

---

## 💡 Ideas

### 6. Month-End Spending Forecast

Project each user's total spend by end of month based on current daily average. Show a "you're on track to spend ₺X this month" banner in the app and include it in the weekly report. Flags months where the projection is significantly above the historical average.

---

### 7. Year-over-Year Comparison

Add a "Bu ay geçen yıl" comparison to the weekly report and the Yapay Zeka tab. Useful context that the current weekly/monthly comparisons don't cover — especially for seasonal spending patterns (vacations, holidays, back-to-school).

---

### 8. iMessage Bot — Quick Expense Entry

Reply to the weekly report iMessage with a natural language message like `"kahve 45 lira"` or `"market 320"` and have it logged as a transaction in YNAB automatically. Would require:
- Relay server to receive incoming iMessages (via `imessage-bridge` or similar)
- NLP parsing (Gemini/Groq) to extract amount, category, merchant
- YNAB API write access to create transactions

High complexity but high impact for daily use.

---

### 9. Push Notifications (PWA)

Browser-based push notifications for budget alerts and the weekly digest — an alternative to iMessage that doesn't require the Mac Mini relay. Each user would need to opt in once in the browser. Requires a Service Worker and a push notification service (e.g. Firebase Cloud Messaging). Significantly more infrastructure than iMessage for a small user base.

---

### 10. Savings Goals Tracker

Define savings goals (e.g. "Tatil fonu: ₺20,000") and track progress over time. Show a progress bar in the app and mention progress in the weekly report. Pulls data from YNAB's goals/budget features if configured, or tracks manually via a `config/goals.json`.

---

## Shipped

| Feature | Date | Notes |
|---|---|---|
| Gemini → Groq automatic fallback | 2026-04 | Groq activates when Gemini is overloaded |
| Server-side AI proxy (`/api/ai/generate`) | 2026-04 | Fixes iOS Safari "Load failed" CORS issue |
| Anomaly Alerts in Yapay Zeka tab | 2026-04 | Highlights categories with >40% week-over-week spike |
| Haftalık Bülten card in Yapay Zeka tab | 2026-04 | AI-generated weekly digest shown in-app |
| Kategori Analizi (Category Deep-Dive) | 2026-04 | On-demand AI analysis per spending category |
| Category chip contrast fix | 2026-04 | Unselected chips now readable in light mode |
| Weekly cron date range bug fix | 2026-04 | `weekStart`/`weekEnd` property name mismatch |
| Weekly email — inline HTML delivery | 2026-04 | Report sent as email body, no Blob storage needed |

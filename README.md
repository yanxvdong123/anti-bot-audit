# Anti-Bot Audit - XCrawl Security Service

**"Your website's first line of defense, tested."**

We audit your site the same way hackers do — with real browser automation, proxy rotation, and evasion techniques. You get a prioritized report of vulnerabilities + fix recommendations from an attacker perspective.

**What makes this different:**
- Not a vulnerability scanner (those look for CVEs)
- We test YOUR anti-bot defenses specifically
- Real browser fingerprint + proxy evasion techniques
- Attacker's POV report

## Service Tiers

### 🆓 Free Scan (Lead Magnet)
- 1 URL, basic scan
- Detection of obvious bot protection (Cloudflare, reCAPTCHA, etc.)
- High-level pass/fail verdict
- Email delivery
- **Purpose:** Capture leads, prove value

### 💰 Full Audit — $299/次
- Up to 20 URLs (main site + key endpoints)
- Full anti-bot bypass testing
- Headers fingerprint analysis
- Cookie/session behavior analysis
- JavaScript challenge evaluation
- WAF detection and effectiveness scoring
- Prioritized vulnerability report
- Remediation checklist
- 5-day turnaround
- PDF report
- 30-min follow-up call

### 💼 Enterprise — $999/月
- Everything in Full Audit
- Monthly re-scan
- Alert when anti-bot config changes
- API access to dashboard
- SLA

## Target Customers
1. **E-commerce** — Price aggregators scraping you? Test if your defenses work.
2. **Fintech** — Financial data is high-value target. Know your exposure.
3. **Healthcare** — HIPAA compliance, patient data protection.
4. **Gaming** — In-game item farming, account takeovers.
5. **SEO/Brand** — Brand impersonation, scraped content.

## Outreach Channel
Post in:
- Hacker News, Reddit r/netsec, r/webdev
- Indie Hackers
- Cold email security teams

## Landing Page (Single Page)

**URL:** anti-bot-audit.xcrawl.com (or xcrawl.com/anti-bot-audit)

**Deployed URL:** TBD — See [DEPLOY.md](DEPLOY.md) for manual deployment instructions

**Headline:** Is Your Website Protected Against Bots?

**Subheadline:** Most companies don't know how easy it is to scrape their data — until it happens.

**Main CTA:** "Get My Free Bot Scan" → leads to form

**Social Proof:** (placeholder)
- "Found 3 vulnerabilities our team missed" — [Company]

## Tech Stack
- Landing page: Static HTML/CSS/JS (xcrawl.com domain)
- Backend: Express.js + SQLite (better-sqlite3)
- Scan engine: XCrawl REST API (xcrawl-api-server-production.up.railway.app)
- Report generation: HTML template (print-to-PDF ready)
- Email: Simple SMTP or Gmail API (pending)

## Setup

```bash
cd projects/anti-bot-audit
npm install
cp .env.example .env   # add your XCrawl API key
npm start
```

See [RUN.md](RUN.md) for full API documentation.

## Next Steps
1. ✅ Create landing page HTML
2. ✅ Build simple URL submission form
3. ✅ Wire to XCrawl actor for basic scan
4. ✅ Create PDF report template
5. Set up email delivery
6. Add payment integration
7. Deploy to production domain
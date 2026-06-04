# Anti-Bot Audit MVP — How to Run

## Quick Start

```bash
cd projects/anti-bot-audit
npm install
npm start
```

Server runs at **http://localhost:3001**

## Environment Variables

Copy `.env.example` to `.env` and fill in:

```bash
PORT=3001
XCRAWL_API_URL=https://xcrawl-api-server-production.up.railway.app
XCRAWL_API_KEY=xc-your-key-here
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| POST | `/api/submit-scan` | Submit lead (email + url) → stores in SQLite |
| POST | `/api/run-scan` | Run audit on a URL → returns structured JSON result |
| GET | `/api/leads` | List all leads |
| GET | `/api/report/:leadId` | Generate HTML report for a lead |

### Submit a lead

```bash
curl -X POST http://localhost:3001/api/submit-scan \
  -H "Content-Type: application/json" \
  -d '{"email":"you@company.com","url":"https://example.com"}'
```

### Run an audit (sync)

```bash
curl -X POST http://localhost:3001/api/run-scan \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com"}'
```

### View all leads

```bash
curl http://localhost:3001/api/leads
```

## Files

```
projects/anti-bot-audit/
├── index.html        # Landing page (with live form)
├── submit.html      # Confirmation page after form submit
├── server.js        # Express server + SQLite + all API routes
├── lib/
│   ├── audit.js    # Audit engine (XCrawl-powered)
│   └── report.js   # HTML report generator
├── data/
│   └── leads.db    # SQLite DB (auto-created)
├── package.json
├── .env.example
└── RUN.md (this file)
```

## How the Audit Works

1. `POST /api/run-scan` → calls XCrawl API to scrape the target URL with a real browser + proxy rotation
2. XCrawl returns metadata: status code, proxy location, content type
3. `auditSite()` analyzes the response:
   - 200 + clean response → **No Protection**
   - 403/451 → **WAF/Access Control detected**
   - 429 → **Rate limiting active**
   - 5xx → **Server error (possible bot block)**
4. Returns structured result with protection level, findings, and recommendations

## Production Deployment Notes

- Server is stateless; data persists in `data/leads.db`
- For production, replace SQLite with PostgreSQL
- XCrawl API key should be kept secret (use real env vars, not `.env` committed to git)
- Add email delivery via Gmail SMTP or SendGrid for the lead capture flow
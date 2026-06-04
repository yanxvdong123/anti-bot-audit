# Deployment Guide — Anti-Bot Audit MVP

## Railway Deployment (Manual Steps Required)

### Prerequisites
1. Railway account logged in (`railway login`)
2. GitHub repo pushed: https://github.com/yanxvdong123/anti-bot-audit

### Steps

**Option A: Via Railway CLI (if token available)**

```bash
cd projects/anti-bot-audit
railway init --name anti-bot-audit
railway up
railway variables set XCRAWL_API_KEY=xc-your-key
```

**Option B: Via Web UI**

1. Go to https://railway.app/dashboard
2. Click "New Project" → "Deploy from GitHub repo"
3. Select `yanxvdong123/anti-bot-audit`
4. Railway auto-detects NIXPACKS builder + `node server.js` from Railway.toml
5. Set env var: `XCRAWL_API_KEY` (your XCrawl API key)
6. Click Deploy

### Port
- Railway sets `PORT` env var dynamically
- Server defaults to 3001 if PORT not set
- Railway.toml uses `node server.js` as startCommand

### Verification
- After deploy, test: `curl https://<your-railway-url>.up.railway.app/health`
- Should return `{"status":"ok"}`

### Known Issues
- `railway login` requires interactive terminal — use `--browserless` flag if in automation
- Set `RAILWAY_API_TOKEN` env var for non-interactive CI/CD environments

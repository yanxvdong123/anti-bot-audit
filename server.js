/**
 * Anti-Bot Audit Server
 * Express server with SQLite DB, lead capture, and audit engine
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
require('dotenv').config();

const { auditSite } = require('./lib/audit');
const { generateReport } = require('./lib/report');

const PORT = process.env.PORT || 3001;
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'leads.db');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Init SQLite DB
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL,
        url TEXT NOT NULL,
        submitted_at TEXT DEFAULT (datetime('now')),
        status TEXT DEFAULT 'pending',
        audit_result TEXT
    )
`);

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// ---- API Routes ----

/**
 * POST /api/submit-scan
 * Submit a lead: email + URL for free scan
 */
app.post('/api/submit-scan', (req, res) => {
    const { email, url } = req.body;

    if (!email || !url) {
        return res.status(400).json({ error: 'email and url are required' });
    }

    // Basic URL validation
    try {
        new URL(url);
    } catch {
        return res.status(400).json({ error: 'Invalid URL format' });
    }

    // Basic email validation
    if (!email.includes('@') || !email.includes('.')) {
        return res.status(400).json({ error: 'Invalid email format' });
    }

    const stmt = db.prepare('INSERT INTO leads (email, url, status) VALUES (?, ?, ?)');
    const result = stmt.run(email, url, 'pending');

    res.json({
        success: true,
        message: "We'll send your scan results in 24 hours!",
        leadId: result.lastInsertRowid
    });
});

/**
 * GET /api/leads
 * List all leads (for admin/debugging)
 */
app.get('/api/leads', (req, res) => {
    const stmt = db.prepare('SELECT * FROM leads ORDER BY submitted_at DESC');
    const leads = stmt.all();
    res.json({ leads });
});

/**
 * POST /api/run-scan
 * Trigger an audit for a given URL
 * Uses XCrawl API to test the target
 */
app.post('/api/run-scan', async (req, res) => {
    const { url } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'url is required' });
    }

    try {
        new URL(url);
    } catch {
        return res.status(400).json({ error: 'Invalid URL format' });
    }

    try {
        const result = await auditSite(url);
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: 'Audit failed', detail: err.message });
    }
});

/**
 * GET /api/report/:leadId
 * Get audit report for a specific lead
 */
app.get('/api/report/:leadId', async (req, res) => {
    const { leadId } = req.params;
    const stmt = db.prepare('SELECT * FROM leads WHERE id = ?');
    const lead = stmt.get(leadId);

    if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
    }

    if (!lead.audit_result) {
        return res.status(404).json({ error: 'No audit result for this lead yet' });
    }

    const auditResult = JSON.parse(lead.audit_result);
    const html = generateReport(auditResult);
    res.type('html').send(html);
});

/**
 * GET /health
 * Health check
 */
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        db: fs.existsSync(DB_PATH) ? 'connected' : 'disconnected'
    });
});

// ---- Submit confirmation page ----
app.get('/submit.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'submit.html'));
});

// Catch-all: serve index.html for unknown GET routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`🔒 Anti-Bot Audit server running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`📋 Leads DB: ${DB_PATH}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down...');
    db.close();
    process.exit(0);
});
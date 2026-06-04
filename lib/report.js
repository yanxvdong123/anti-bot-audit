/**
 * PDF Report Generator - Creates HTML audit reports ready for PDF export
 */

/**
 * Generate an HTML audit report
 * @param {Object} auditResult - Result from auditSite()
 * @returns {string} HTML report
 */
function generateReport(auditResult) {
    const { url, success, statusCode, timestamp, protectionLevel, protectionScore, detectedSystems, findings, recommendations, rawHeaders } = auditResult;

    const protectionLabel = {
        'none': '❌ No Protection',
        'basic': '⚠️ Basic Protection',
        'moderate': '⚠️ Moderate Protection',
        'strong': '✅ Strong Protection',
        'unknown': '❓ Unknown'
    }[protectionLevel] || protectionLabel;

    const statusColor = {
        'none': '#ff4444',
        'basic': '#ffaa00',
        'moderate': '#ff8800',
        'strong': '#00cc00',
        'unknown': '#888888'
    }[protectionLevel] || '#888888';

    const detectedSystemsHTML = detectedSystems.length > 0
        ? detectedSystems.map(s => `<li><strong>${s.system}</strong> <span>(confidence: ${s.confidence})</span></li>`).join('')
        : '<li>No known anti-bot systems detected</li>';

    const findingsHTML = findings.length > 0
        ? findings.map(f => `<li><strong>[${f.severity.toUpperCase()}]</strong> ${f.detail}</li>`).join('')
        : '<li>No challenge pages or access denials detected</li>';

    const recommendationsHTML = recommendations.map(r => `
        <div class="rec-item priority-${r.priority}">
            <div class="rec-priority">${r.priority.toUpperCase()}</div>
            <div class="rec-content">
                <strong>${r.action}</strong>
                <p>${r.detail}</p>
            </div>
        </div>
    `).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Anti-Bot Audit Report - ${new URL(url).hostname}</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Segoe UI', system-ui, sans-serif; background: #0a0a0a; color: #e0e0e0; padding: 40px; }
        .container { max-width: 800px; margin: 0 auto; }
        h1 { font-size: 28px; margin-bottom: 8px; color: #00ff00; }
        h2 { font-size: 20px; margin: 36px 0 16px; border-bottom: 1px solid #333; padding-bottom: 8px; }
        h3 { font-size: 15px; margin-bottom: 8px; color: #00ff00; }
        .meta { font-size: 13px; color: #888; margin-bottom: 32px; }
        .badge { display: inline-block; background: ${statusColor}22; border: 1px solid ${statusColor}; color: ${statusColor}; padding: 8px 20px; border-radius: 4px; font-weight: 700; margin-bottom: 24px; }
        .score-bar { background: #1a1a1a; border-radius: 8px; padding: 20px 24px; margin-bottom: 24px; }
        .score-row { display: flex; align-items: center; gap: 16px; }
        .score-value { font-size: 36px; font-weight: 800; color: ${statusColor}; }
        .score-label { color: #888; font-size: 14px; }
        .bar-track { flex: 1; height: 8px; background: #333; border-radius: 4px; overflow: hidden; }
        .bar-fill { height: 100%; background: ${statusColor}; border-radius: 4px; width: ${protectionScore}%; }
        .section { background: #111; border: 1px solid #222; border-radius: 8px; padding: 24px; margin-bottom: 20px; }
        ul { list-style: none; padding: 0; }
        ul li { padding: 10px 0; border-bottom: 1px solid #222; font-size: 14px; }
        ul li:last-child { border-bottom: none; }
        ul li strong { color: #00ff00; }
        ul li span { color: #888; font-size: 12px; }
        .rec-item { display: flex; gap: 14px; padding: 16px 0; border-bottom: 1px solid #222; }
        .rec-item:last-child { border-bottom: none; }
        .rec-priority { font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 3px; white-space: nowrap; align-self: center; }
        .priority-critical .rec-priority { background: #ff444422; color: #ff4444; border: 1px solid #ff4444; }
        .priority-high .rec-priority { background: #ff880022; color: #ff8800; border: 1px solid #ff8800; }
        .priority-medium .rec-priority { background: #ffaa0022; color: #ffaa00; border: 1px solid #ffaa00; }
        .priority-low .rec-priority { background: #00ff0022; color: #00ff00; border: 1px solid #00ff00; }
        .priority-info .rec-priority { background: #88888822; color: #888; border: 1px solid #888; }
        .rec-content strong { display: block; margin-bottom: 4px; }
        .rec-content p { color: #888; font-size: 13px; }
        .headers-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .header-item { background: #1a1a1a; padding: 8px 12px; border-radius: 4px; font-size: 12px; font-family: 'Courier New', monospace; }
        .header-key { color: #00ff00; }
        .header-val { color: #888; }
        .footer { text-align: center; padding: 32px 0; font-size: 12px; color: #555; }
        @media print { body { background: #fff; color: #000; } .section { border-color: #ddd; } }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔒 Anti-Bot Audit Report</h1>
        <div class="meta">Target: <a href="${url}" style="color:#00ff00">${url}</a> &nbsp;|&nbsp; Scanned: ${new Date(timestamp).toLocaleString()} &nbsp;|&nbsp; Status: ${statusCode || 'N/A'}</div>
        <div class="badge">${protectionLabel}</div>

        <div class="score-bar">
            <div class="score-row">
                <div class="score-value">${protectionScore}/100</div>
                <div class="score-label">Protection Score</div>
                <div class="bar-track"><div class="bar-fill"></div></div>
            </div>
        </div>

        <h2>📋 Executive Summary</h2>
        <div class="section">
            <p>This audit tested <strong>${url}</strong> using XCrawl's browser automation with proxy rotation — the same techniques attackers use to scrape or abuse your site.</p>
            <br>
            <p><strong>Verdict:</strong> Your site's anti-bot protection is rated as <strong style="color:${statusColor}">${protectionLevel.toUpperCase()}</strong>.</p>
            ${detectedSystems.length > 0 ? `<p>We detected: <strong>${detectedSystems.map(s => s.system).join(', ')}</strong></p>` : '<p>No known anti-bot/WAF systems were detected in use.</p>'}
        </div>

        <h2>🛡️ Detected Systems</h2>
        <div class="section">
            <ul>${detectedSystemsHTML}</ul>
        </div>

        <h2>🔍 Findings</h2>
        <div class="section">
            <ul>${findingsHTML}</ul>
        </div>

        <h2>📌 Recommendations</h2>
        <div class="section">
            ${recommendationsHTML}
        </div>

        <h2>📄 Raw Headers (Partial)</h2>
        <div class="section">
            <div class="headers-grid">
                ${Object.entries(rawHeaders || {}).slice(0, 20).map(([k, v]) =>
                    `<div class="header-item"><span class="header-key">${k}</span>: <span class="header-val">${String(v).substring(0, 60)}</span></div>`
                ).join('')}
            </div>
        </div>

        <div class="footer">
            Generated by <strong>Anti-Bot Audit</strong> — Powered by XCrawl &nbsp;|&nbsp; Report Date: ${new Date().toISOString().split('T')[0]}
        </div>
    </div>
</body>
</html>`;
}

/**
 * Save report to a file
 */
async function saveReport(auditResult, filePath) {
    const fs = require('fs');
    const html = generateReport(auditResult);
    fs.writeFileSync(filePath, html, 'utf-8');
    return filePath;
}

module.exports = { generateReport, saveReport };
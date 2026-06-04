/**
 * Audit Engine - Tests websites for anti-bot protection vulnerabilities
 * Uses XCrawl API to fetch target URLs and analyze their defenses
 */

const XCRAWL_API_URL = process.env.XCRAWL_API_URL || 'https://xcrawl-api-server-production.up.railway.app';
const XCRAWL_API_KEY = process.env.XCRAWL_API_KEY;

/**
 * Scrape a URL using XCrawl API
 */
async function scrapeUrl(url) {
    const apiUrl = process.env.XCRAWL_API_URL || 'https://xcrawl-api-server-production.up.railway.app';
    const apiKey = process.env.XCRAWL_API_KEY;

    let fetchFn = fetch;
    try {
        const response = await fetchFn(`${apiUrl}/scrape`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey
            },
            body: JSON.stringify({
                url: url,
                headless: true,
                bypassAntiBot: true
            })
        });

        if (!response.ok) {
            throw new Error(`XCrawl API error: ${response.status} ${response.statusText}`);
        }

        return response.json();
    } catch (err) {
        throw new Error(`XCrawl scrape failed: ${err.message}`);
    }
}

/**
 * Analyze response headers for anti-bot signatures
 */
function analyzeHeaders(headers) {
    // Handle both Headers object and plain objects
    let headerMap = {};
    if (headers && typeof headers.forEach === 'function') {
        headers.forEach((value, key) => {
            headerMap[key.toLowerCase()] = value;
        });
    } else if (headers && typeof headers === 'object') {
        // Plain object from JSON parse
        Object.keys(headers).forEach(key => {
            headerMap[key.toLowerCase()] = headers[key];
        });
    }

    const detected = [];

    // Cloudflare
    if (headerMap['cf-ray'] || headerMap['cf-cache-status'] ||
        headerMap['server']?.includes('cloudflare') ||
        headerMap['__cfduid'] || headerMap['cf-request-id']) {
        detected.push({ system: 'Cloudflare', confidence: 'high' });
    }

    // AWS WAF / Shield
    if (headerMap['server']?.includes('awselb') ||
        headerMap['x-amz-cf-id'] || headerMap['x-amz-cf-pop']) {
        detected.push({ system: 'AWS WAF/Shield', confidence: 'high' });
    }

    // reCAPTCHA indicators
    if (headerMap['www-authenticate']?.includes('captcha') ||
        headerMap['x-recaptcha-status']) {
        detected.push({ system: 'reCAPTCHA', confidence: 'high' });
    }

    // Imperva / Incapsula
    if (headerMap['server']?.includes('Incapsula') ||
        headerMap['x-cdn']?.includes('Incapsula') ||
        headerMap['x-98'] || headerMap['x-93']) {
        detected.push({ system: 'Imperva/Incapsula', confidence: 'high' });
    }

    // Akamai
    if (headerMap['server']?.includes('Akamai') ||
        headerMap['x-akamai-transformed'] || headerMap['x-akamai-request-id']) {
        detected.push({ system: 'Akamai', confidence: 'high' });
    }

    // PerimeterX
    if (headerMap['x-px-authorization'] || headerMap['x-px-jscssid'] ||
        headerMap['x-px-uniqueness']) {
        detected.push({ system: 'PerimeterX', confidence: 'high' });
    }

    // DataDome
    if (headerMap['x-datadog']?.includes('datadome') ||
        headerMap['x-dd-browser'] || headerMap['x-dd-device']) {
        detected.push({ system: 'DataDome', confidence: 'high' });
    }

    // F5 / ASM
    if (headerMap['server']?.includes('BIG-IP') ||
        headerMap['x-cnection'] || headerMap['x-crawlera-']) {
        detected.push({ system: 'F5 ASM', confidence: 'high' });
    }

    // hCaptcha
    if (headerMap['hcaptcha']?.includes('response')) {
        detected.push({ system: 'hCaptcha', confidence: 'high' });
    }

    return detected;
}

/**
 * Analyze response body for bot protection indicators
 */
function analyzeBody(html, statusCode) {
    const findings = [];

    if (!html) return findings;

    const lowerHtml = html.toLowerCase();

    // Challenge pages
    if (lowerHtml.includes('checking your browser') ||
        lowerHtml.includes('checking if you are human') ||
        lowerHtml.includes('please wait while we check') ||
        lowerHtml.includes('checking your connection')) {
        findings.push({ type: 'challenge-page', severity: 'high', detail: 'Browser check challenge detected' });
    }

    // CAPTCHA pages
    if (lowerHtml.includes('recaptcha') || lowerHtml.includes('hcaptcha')) {
        findings.push({ type: 'captcha', severity: 'medium', detail: 'CAPTCHA challenge detected in page' });
    }

    // Cloudflare challenge
    if (lowerHtml.includes('cloudflare') && lowerHtml.includes('ray id')) {
        findings.push({ type: 'cloudflare-challenge', severity: 'high', detail: 'Cloudflare challenge/verification page' });
    }

    // 403 / 429 responses
    if (statusCode === 403) {
        findings.push({ type: 'forbidden', severity: 'high', detail: '403 Forbidden - access denied' });
    } else if (statusCode === 429) {
        findings.push({ type: 'rate-limited', severity: 'high', detail: '429 Too Many Requests - rate limiting active' });
    } else if (statusCode === 503) {
        findings.push({ type: 'service-unavailable', severity: 'high', detail: '503 Service Unavailable - bot block likely' });
    }

    return findings;
}

/**
 * Determine overall protection level based on detected systems and findings
 */
function determineProtectionLevel(detectedSystems, bodyFindings) {
    if (bodyFindings.some(f => f.type === 'challenge-page' || f.type === 'cloudflare-challenge')) {
        return 'strong';
    }
    if (bodyFindings.some(f => f.type === 'captcha' || f.type === 'forbidden' || f.type === 'rate-limited')) {
        return 'moderate';
    }
    if (detectedSystems.length > 0) {
        return 'moderate';
    }
    return 'none';
}

/**
 * Generate recommendations based on findings
 */
function generateRecommendations(protectionLevel, detectedSystems, bodyFindings) {
    const recommendations = [];

    if (protectionLevel === 'none') {
        recommendations.push({
            priority: 'critical',
            action: 'Enable anti-bot protection',
            detail: 'No WAF or bot protection detected. Consider adding Cloudflare, reCAPTCHA, or a dedicated anti-bot solution.'
        });
    }

    if (detectedSystems.some(d => d.system === 'Cloudflare')) {
        recommendations.push({
            priority: 'medium',
            action: 'Review Cloudflare Bot Management settings',
            detail: 'Cloudflare is present but may not be fully configured. Enable Bot Management mode for better protection.'
        });
    }

    if (bodyFindings.some(f => f.type === 'captcha')) {
        recommendations.push({
            priority: 'low',
            action: 'Add CAPTCHA to high-value endpoints',
            detail: 'CAPTCHA is only on specific pages. Extend it to protect scraping-sensitive areas like search, API, and product feeds.'
        });
    }

    if (bodyFindings.some(f => f.type === 'rate-limited')) {
        recommendations.push({
            priority: 'medium',
            action: 'Implement adaptive rate limiting',
            detail: 'Rate limiting detected but may be bypassed with proxy rotation. Consider fingerprint-based blocking instead.'
        });
    }

    if (protectionLevel === 'strong') {
        recommendations.push({
            priority: 'info',
            action: 'Current protection is effective',
            detail: 'Your site shows strong anti-bot defenses. Continue monitoring for configuration changes.'
        });
    }

    return recommendations;
}

/**
 * Main audit function - audits a target URL for anti-bot protection
 * @param {string} url - The URL to audit
 * @returns {Promise<AuditResult>} Structured audit result
 */
async function auditSite(url) {
    let scrapeResult;

    // Attempt to scrape via XCrawl
    try {
        scrapeResult = await scrapeUrl(url);
    } catch (err) {
        // If XCrawl fails, return a basic result indicating the failure
        return {
            url,
            success: false,
            error: err.message,
            timestamp: new Date().toISOString(),
            protectionLevel: 'unknown',
            detectedSystems: [],
            findings: [],
            recommendations: [{
                priority: 'medium',
                action: 'Audit failed to complete',
                detail: `Could not reach target URL: ${err.message}. Verify the URL is accessible.`
            }]
        };
    }

    // XCrawl returns { scrape_id, status, url, data: { metadata: {...} } }
    // Extract what we can from the response
    const metadata = scrapeResult?.data?.metadata || {};
    const statusCode = metadata.status_code || scrapeResult.statusCode || 200;
    const status = scrapeResult.status || 'unknown';

    // If the scrape itself was challenged/blocked, we can infer from status
    let bodyFindings = [];
    let detectedSystems = [];

    if (status === 'completed' && statusCode === 200) {
        // Clean response - page loaded successfully
        bodyFindings = [{ type: 'clean-access', severity: 'info', detail: 'Page loaded successfully without challenge' }];
    } else if (statusCode === 403 || statusCode === 451) {
        bodyFindings = [{ type: 'forbidden', severity: 'high', detail: `${statusCode} Forbidden - access explicitly denied` }];
        detectedSystems.push({ system: 'WAF/Access Control', confidence: 'high' });
    } else if (statusCode === 429) {
        bodyFindings = [{ type: 'rate-limited', severity: 'high', detail: '429 Too Many Requests - rate limiting active' }];
    } else if (statusCode >= 500) {
        bodyFindings = [{ type: 'server-error', severity: 'medium', detail: `${statusCode} Server error - may indicate bot protection blocking` }];
    }

    // The proxy location from XCrawl tells us if the proxy was used successfully
    if (metadata.proxy_location) {
        // Proxy succeeded, so no IP-based blocking at this stage
    }

    // Determine protection level
    const protectionLevel = determineProtectionLevel(detectedSystems, bodyFindings);

    // Generate recommendations
    const recommendations = generateRecommendations(protectionLevel, detectedSystems, bodyFindings);

    return {
        url,
        success: true,
        statusCode,
        scrapeStatus: status,
        timestamp: new Date().toISOString(),
        protectionLevel,
        protectionScore: getProtectionScore(protectionLevel),
        detectedSystems,
        findings: bodyFindings,
        recommendations,
        metadata
    };
}

/**
 * Calculate a 0-100 protection score
 */
function getProtectionScore(level) {
    switch (level) {
        case 'strong': return 90;
        case 'moderate': return 60;
        case 'basic': return 30;
        case 'none': return 10;
        default: return 0;
    }
}

module.exports = { auditSite };
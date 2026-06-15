// Run with: node docs/take-screenshots.mjs
// Requires: npx playwright install chromium (already installed via npx playwright)
import { execSync } from 'child_process';
import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = 'http://localhost:3000';
const OUT  = path.join(__dirname, 'screenshots');

const browser = await chromium.launch({ headless: true });
const ctx     = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page    = await ctx.newPage();

// Login
await page.goto(BASE + '/login');
await page.waitForLoadState('networkidle');
await page.screenshot({ path: `${OUT}/01-login.png` });
console.log('✓ 01-login.png');

await page.fill('input[name="username"]', 'superadmin');
await page.fill('input[name="password"]', 'Admin@1234');
await page.click('button[type="submit"]');
await page.waitForURL('**/dashboard');
await page.waitForLoadState('networkidle');

// Dashboard
await page.screenshot({ path: `${OUT}/02-dashboard.png` });
console.log('✓ 02-dashboard.png');

// Credential Vault
await page.goto(BASE + '/credentials');
await page.waitForLoadState('networkidle');
await page.screenshot({ path: `${OUT}/03-credentials.png` });
console.log('✓ 03-credentials.png');

// Reveal Password
const revealBtn = page.locator('td button', { hasText: 'Reveal' }).first();
await revealBtn.click();
await page.waitForTimeout(1000);
await page.screenshot({ path: `${OUT}/04-reveal-password.png` });
console.log('✓ 04-reveal-password.png');

// Audit Log
await page.goto(BASE + '/audit-logs');
await page.waitForLoadState('networkidle');
await page.screenshot({ path: `${OUT}/05-audit-log.png` });
console.log('✓ 05-audit-log.png');

// Systems
await page.goto(BASE + '/systems');
await page.waitForLoadState('networkidle');
await page.screenshot({ path: `${OUT}/06-systems.png` });
console.log('✓ 06-systems.png');

await browser.close();
console.log('\nDone — saved to docs/screenshots/');

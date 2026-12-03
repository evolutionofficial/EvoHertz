// Browser checks for the no-login shell: the app opens on the tuner, has no sign-in or account screens,
// Settings has no Account group, and nothing calls Supabase. Builds www/ first, then serves it locally.
// Chromium: set PW_EXE to the browser binary, or leave it unset to use Playwright's own install.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const WWW = join(ROOT, 'www');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };

let server, base, browser;

beforeAll(async () => {
  execFileSync(process.execPath, [join(ROOT, 'tools', 'build.mjs')], { cwd: ROOT, stdio: 'ignore' });
  server = createServer(async (req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = normalize(join(WWW, p.endsWith('/') ? p + 'index.html' : p));
    if (!f.startsWith(WWW)) return void res.writeHead(403).end();
    try { res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }).end(await readFile(f)); }
    catch { res.writeHead(404).end(); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ executablePath: process.env.PW_EXE || undefined });
}, 120000);

afterAll(async () => {
  await browser?.close();
  await new Promise((ok) => (server ? server.close(ok) : ok()));
});

// Opens the app in a fresh profile and waits for the tuner. Collects page errors and every request URL.
async function openApp(context) {
  const page = await context.newPage();
  const errors = [];
  const urls = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => urls.push(r.url()));
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#tune.on');
  return { page, errors, urls };
}

describe('no-login shell', () => {
  it('(a) a fresh load opens the tuner directly, with no welcome or account screen in the DOM', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    try {
      const { page, errors } = await openApp(ctx);
      const state = await page.evaluate(() => ({
        on: [...document.querySelectorAll('.v.on')].map((e) => e.id),
        welcome: !!document.querySelector('#welcome'),
        acct: !!document.querySelector('#acct'),
      }));
      expect(state).toEqual({ on: ['tune'], welcome: false, acct: false });
      expect(errors).toEqual([]);
    } finally { await ctx.close(); }
  }, 60000);

  it('(b) old sign-in keys are removed at startup, and the tuner still opens', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    try {
      const { page } = await openApp(ctx);
      await page.evaluate(() => {
        localStorage.setItem('evohertz-guest', '1');
        localStorage.setItem('evohertz-auth-hint', JSON.stringify({ id: 'test-id', name: 'Test' }));
        localStorage.setItem('sb-testproject-auth-token', '{}');
      });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#tune.on');
      const left = await page.evaluate(() => Object.keys(localStorage).filter((k) =>
        k === 'evohertz-guest' || k === 'evohertz-auth-hint' || /^sb-.+-auth-token$/.test(k)));
      expect(left).toEqual([]);
      const on = await page.evaluate(() => [...document.querySelectorAll('.v.on')].map((e) => e.id));
      expect(on).toEqual(['tune']);
    } finally { await ctx.close(); }
  }, 60000);

  it('(c) Settings has no Account group but keeps its rows, and About still shows the logo', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    try {
      const { page, errors } = await openApp(ctx);
      await page.click('#tnLib');
      await page.waitForSelector('#settings.on');
      const s = await page.evaluate(() => ({
        groups: [...document.querySelectorAll('#setbody .sgrp')].map((e) => e.textContent),
        rows: [...document.querySelectorAll('#setbody .srow .lbl')].map((e) => e.childNodes[0].textContent),
      }));
      expect(s.groups).toContain('Appearance');
      expect(s.groups).toContain('About');
      expect(s.groups).not.toContain('Account');
      for (const row of ['Theme', 'Performance', 'About EvoHertz', 'Privacy Policy', 'Terms of Service', 'Contact support']) {
        expect(s.rows).toContain(row);
      }
      await page.evaluate(() => [...document.querySelectorAll('#setbody .srow')].find((r) => r.textContent.includes('About EvoHertz')).click());
      await page.waitForSelector('#doc.on');
      const logo = await page.evaluate(() => document.querySelectorAll('#docbody .lgw svg.lg').length);
      expect(logo).toBe(1);
      expect(errors).toEqual([]);
    } finally { await ctx.close(); }
  }, 60000);

  it('(d) no request goes to a Supabase host while the app loads', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    try {
      const { page, urls } = await openApp(ctx);
      await page.waitForTimeout(500);
      expect(urls.some((u) => u.startsWith(base))).toBe(true);
      expect(urls.filter((u) => /supabase/i.test(u))).toEqual([]);
    } finally { await ctx.close(); }
  }, 60000);
});

import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
export async function launch(w = 1280, h = 720) {
  const browser = await puppeteer.launch({ args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], executablePath: await chromium.executablePath(), headless: 'shell', defaultViewport: { width: w, height: h } });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  page.on('requestfailed', (r) => errors.push(`[requestfailed] ${r.url()}`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`[http ${r.status()}] ${r.url()}`); });
  return { browser, page, errors };
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const clickText = async (page, text) => { const ok = await page.evaluate((t) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim().toLowerCase() === t.toLowerCase() && !x.disabled); if (b) { b.click(); return true; } return false; }, text); if (!ok) throw new Error('button not found: ' + text); };
export const textbox = (page) => page.evaluate(() => document.querySelector('.textbox p')?.textContent ?? null);

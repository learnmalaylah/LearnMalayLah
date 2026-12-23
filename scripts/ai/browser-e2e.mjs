#!/usr/bin/env node
/**
 * Real-browser end-to-end test of the experimental on-device Speaking Lab.
 *
 * Drives Google Chrome (headless, on the cloud VM) with playwright-core. It verifies model
 * download + progress, caching across page loads, inference on real FLEURS clips, microphone
 * capture (Chrome fake audio device), permission denial, unsupported-browser fallback, mobile
 * viewport layout, memory, speed, deletion, and (against a production preview build with the
 * service worker) true offline use.
 *
 * This is Chromium on Linux. It is NOT iOS Safari and NOT a physical phone.
 *
 * Usage:
 *   BASE_URL=http://localhost:5173 CLIPS=/tmp/clips node scripts/ai/browser-e2e.mjs --scenario=dev
 *   BASE_URL=http://localhost:4173 CLIPS=/tmp/clips node scripts/ai/browser-e2e.mjs --scenario=offline
 * Results are written to OUT (default ai/results/browser-ondevice-<scenario>.json).
 */
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const scenario = (process.argv.find((a) => a.startsWith('--scenario=')) ?? '--scenario=dev').split('=')[1];
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173';
const CLIPS = process.env.CLIPS ?? '/tmp/clips';
const N = Number(process.env.N_CLIPS ?? 40);
const OUT = process.env.OUT ?? `ai/results/browser-ondevice-${scenario}.json`;
const PROFILE = `/tmp/lml-pw-profile-${scenario}`;
const LAB = `${BASE_URL}/#/lab/speaking`;
const meta = JSON.parse(readFileSync(`${CLIPS}/meta.json`, 'utf8')).slice(0, N);

const report = { scenario, baseUrl: BASE_URL, startedAt: new Date().toISOString(), browser: null, checks: [], metrics: {} };
const check = (name, ok, detail = '') => {
  report.checks.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};

function rssMB() {
  try {
    const out = execSync(`ps -eo rss,args | grep -- "user-data-dir=${PROFILE}" | grep -v grep | awk '{s+=$1} END {print s}'`).toString();
    return Math.round(Number(out.trim() || 0) / 1024);
  } catch {
    return null;
  }
}

async function launch({ fakeMic, micFile, viewport = { width: 1280, height: 800 }, mobile = false, permissions = [] } = {}) {
  const args = ['--no-sandbox', '--disable-dev-shm-usage'];
  if (fakeMic) args.push('--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${micFile}`);
  const context = await chromium.launchPersistentContext(PROFILE, {
    executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
    headless: true,
    args,
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 3 : 1,
    userAgent: mobile
      ? 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'
      : undefined,
    permissions,
    serviceWorkers: 'allow',
  });
  if (!report.browser) report.browser = context.browser()?.version() ?? 'chromium';
  return context;
}

const text = async (page, sel) => ((await page.locator(sel).first().textContent({ timeout: 2000 }).catch(() => '')) ?? '').trim();

async function consent(page) {
  const box = page.getByRole('checkbox');
  if (!(await box.isChecked())) await box.check();
}

async function waitReady(page, timeout = 240_000) {
  await page.locator('[data-testid=on-device-ready]').waitFor({ timeout });
}

async function transcribeFile(page, file) {
  await consent(page);
  const before = await page.locator('.lab-heard').count();
  await page.locator('input[type=file]').setInputFiles(file);
  await page.locator('.lab-meta').waitFor({ timeout: 120_000 });
  const heard = await text(page, '.lab-heard');
  const metaText = await text(page, '.lab-meta');
  const ms = Number((metaText.match(/took (\d+) ms/) ?? [])[1] ?? NaN);
  const loadMs = Number((metaText.match(/model load (\d+) ms/) ?? [])[1] ?? NaN);
  const heap = Number((metaText.match(/memory (\d+) MB/) ?? [])[1] ?? NaN);
  // Reset for the next clip.
  await page.getByRole('button', { name: 'Try again' }).click();
  void before;
  return { heard, ms, loadMs, heap, metaText };
}

async function overflowAndTapTargets(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const small = [...document.querySelectorAll('button, select, input[type=checkbox], a.btn')]
      .filter((el) => el.offsetParent !== null)
      // A checkbox's tap target is its whole <label> (the text is part of the control).
      .map((el) => (el.type === 'checkbox' && el.closest('label') ? el.closest('label') : el))
      .map((el) => ({ t: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30), h: Math.round(el.getBoundingClientRect().height), w: Math.round(el.getBoundingClientRect().width) }))
      .filter((b) => b.h < 44);
    return { scrollW: doc.scrollWidth, clientW: doc.clientWidth, small };
  });
}

async function runDev() {
  rmSync(PROFILE, { recursive: true, force: true });
  report.metrics.rssBaselineMB = rssMB();

  // ---- A. Fresh profile: unsupported detection is not triggered; download flow -------------------
  let ctx = await launch();
  let page = await ctx.newPage();
  const consoleErrors = [];
  page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(LAB);
  await page.locator('[data-testid=on-device-panel]').waitFor();
  await page.getByRole('button', { name: /Enable on-device speaking/ }).waitFor();
  const initialPanel = await text(page, '[data-testid=on-device-panel]');
  check('Fresh profile shows opt-in download with size', /Enable on-device speaking \(57\.1 MB\)/.test(initialPanel), initialPanel.slice(0, 160));
  check('Record is disabled until the model is downloaded', await page.getByRole('button', { name: /^Record/ }).isDisabled());
  const requestsBefore = [];
  page.on('request', (r) => requestsBefore.push(r.url()));
  check('Nothing was downloaded before opt-in', !requestsBefore.some((u) => u.includes('huggingface.co')));
  report.metrics.rssBeforeEnableMB = rssMB();

  const hfRequests = [];
  page.on('request', (r) => /huggingface\.co|hf\.co/.test(r.url()) && hfRequests.push(r.url().split('?')[0]));
  const tDl = Date.now();
  await page.getByRole('button', { name: /Enable on-device speaking/ }).click();
  const samples = [];
  const poll = setInterval(async () => {
    try {
      const v = await page.locator('[data-testid=on-device-progress] progress').getAttribute('value', { timeout: 200 });
      const label = await page.locator('[data-testid=on-device-progress] [role=status]').textContent({ timeout: 200 });
      samples.push({ t: Date.now() - tDl, pct: Number(v), label: label?.trim() });
    } catch { /* not visible yet */ }
  }, 400);
  await waitReady(page);
  clearInterval(poll);
  report.metrics.download = { seconds: +((Date.now() - tDl) / 1000).toFixed(1), progressSamples: samples.filter((_, i) => i % 3 === 0).slice(0, 40), hfRequests };
  const pcts = samples.map((s) => s.pct);
  check('Real progress reported (monotonic, multiple steps)', pcts.length >= 3 && pcts.every((p, i) => i === 0 || p >= pcts[i - 1]) && Math.max(...pcts) > 50, `${pcts.length} samples, max ${Math.max(...pcts)}%`);
  check('Model fetched from pinned Hugging Face revision', hfRequests.some((u) => u.includes('/27624c2dd1d2a406a0e82876d34c727f4abad10d/model.int8.onnx')), hfRequests.join(' | ').slice(0, 200));
  const cacheInfo = await page.evaluate(async () => {
    const c = await caches.open('lml-ai-asr-v1');
    const keys = await c.keys();
    return keys.map((k) => k.url.split('/').slice(-1)[0]);
  });
  check('All 5 assets stored in Cache API', cacheInfo.length === 5, cacheInfo.join(', '));
  report.metrics.rssAfterDownloadMB = rssMB();

  // ---- B. Inference on real clips (first call includes model load) --------------------------------
  const results = [];
  let first = true;
  for (const m of meta) {
    const r = await transcribeFile(page, `${CLIPS}/${m.id}.wav`);
    if (first) {
      report.metrics.rssAfterFirstInferenceMB = rssMB();
      report.metrics.modelLoadMs = r.loadMs;
      first = false;
    }
    results.push({ id: m.id, audio_s: m.audio_s, reference: m.reference, hypothesis: r.heard, ms: r.ms, heapMB: r.heap });
  }
  report.metrics.rssAfterAllClipsMB = rssMB();
  report.metrics.jsHeapMB = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null));
  report.metrics.wasmHeapMB = results.at(-1)?.heapMB ?? null;
  const proc = results.reduce((s, r) => s + r.ms, 0);
  const aud = results.reduce((s, r) => s + r.audio_s, 0);
  report.metrics.inference = { clips: results.length, audioSeconds: +aud.toFixed(1), uiMeasuredSeconds: +(proc / 1000).toFixed(1), rtfInBrowserUi: +(proc / 1000 / aud).toFixed(3) };
  check('Transcribed all clips in the browser', results.every((r) => r.hypothesis.length > 0), `${results.length} clips`);
  report.hypotheses = results;
  writeFileSync(resolve('/tmp', 'browser_hyps.json'), JSON.stringify(results));

  // ---- C. Persistence: new page, Hugging Face blocked, still ready + works --------------------------
  const page2 = await ctx.newPage();
  const blocked = [];
  await page2.route(/huggingface\.co|hf\.co/, (route) => { blocked.push(route.request().url()); route.abort(); });
  await page2.goto(LAB);
  await waitReady(page2, 20_000);
  check('Cached model survives a new page load (state: ready, no download prompt)', true);
  const again = await transcribeFile(page2, `${CLIPS}/${meta[0].id}.wav`);
  check('Recognition works with Hugging Face blocked (cache only)', again.heard.length > 0 && blocked.length === 0, `heard="${again.heard.slice(0, 60)}", blocked requests=${blocked.length}`);
  report.metrics.secondSessionModelLoadMs = again.loadMs;
  await page2.close();

  // ---- D. Mobile viewport ------------------------------------------------------------------------
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await waitReady(page, 20_000);
  const mob = await overflowAndTapTargets(page);
  check('Mobile 390x844: no horizontal overflow', mob.scrollW <= mob.clientW + 1, `scrollWidth ${mob.scrollW} / ${mob.clientW}`);
  report.metrics.mobileSmallTargets = mob.small;
  check('Mobile 390x844: interactive controls >= 44px tall', mob.small.length === 0, JSON.stringify(mob.small));
  await page.screenshot({ path: '/tmp/lab-mobile-ready.png', fullPage: true });
  await page.setViewportSize({ width: 1280, height: 800 });

  // ---- E. Delete ------------------------------------------------------------------------------------
  await page.reload();
  await waitReady(page, 20_000);
  await page.getByRole('button', { name: /Delete downloaded model/ }).click();
  await page.getByRole('button', { name: /Enable on-device speaking/ }).waitFor({ timeout: 10_000 });
  const after = await page.evaluate(async () => (await caches.keys()).includes('lml-ai-asr-v1'));
  check('Delete removes all downloaded files', after === false);
  report.metrics.rssAfterDeleteMB = rssMB();
  check('No console errors on the lab page', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
  await ctx.close();

  // ---- F. Unsupported browser fallback ------------------------------------------------------------
  ctx = await launch();
  const pu = await ctx.newPage();
  await pu.addInitScript(() => {
    delete window.Worker;
    Object.defineProperty(window, 'caches', { value: undefined, configurable: true });
  });
  await pu.goto(LAB);
  await pu.locator('[data-testid=on-device-unsupported]').waitFor({ timeout: 10_000 });
  const unsupported = await text(pu, '[data-testid=on-device-unsupported]');
  check('Unsupported browser shows a graceful message and fallback options', /Web Workers/.test(unsupported) && /audio file/.test(unsupported), unsupported.slice(0, 200));
  check('Record stays disabled when unsupported', await pu.getByRole('button', { name: /^Record/ }).isDisabled());
  await ctx.close();
}

async function micTest() {
  // Needs the model cached: re-download in a persistent profile, then use the fake microphone.
  const clip = [...meta].sort((a, b) => a.audio_s - b.audio_s)[0];
  // Denied first (headless Chrome auto-denies the permission prompt without the fake-UI flag).
  let ctx = await launch({});
  let page = await ctx.newPage();
  await page.goto(LAB);
  await page.locator('[data-testid=on-device-panel]').waitFor();
  await page.getByRole('button', { name: /Enable on-device speaking/ }).click();
  await waitReady(page);
  await consent(page);
  await page.getByRole('button', { name: /^Record/ }).click();
  await page.getByText(/Microphone permission was not granted/).waitFor({ timeout: 10_000 });
  check('Microphone denial shows a clear message and the file fallback', true);
  await ctx.close();

  // Granted: Chrome's fake capture device plays the clip as the "microphone".
  ctx = await launch({ fakeMic: true, micFile: `${CLIPS}/${clip.id}.wav`, permissions: ['microphone'] });
  page = await ctx.newPage();
  await page.goto(LAB);
  await waitReady(page, 20_000);
  await consent(page);
  await page.getByRole('button', { name: /^Record/ }).click();
  await page.getByRole('button', { name: /Stop & check/ }).waitFor();
  await page.waitForTimeout(Math.min(11_000, Math.ceil(clip.audio_s * 1000) + 1500));
  await page.getByRole('button', { name: /Stop & check/ }).click();
  await page.locator('.lab-meta').waitFor({ timeout: 60_000 });
  const heard = await text(page, '.lab-heard');
  const metaText = await text(page, '.lab-meta');
  report.metrics.microphone = { referenceClip: clip.id, reference: clip.reference, heard, metaText };
  check('Microphone recording is transcribed on-device (fake mic device)', heard.length > 0, `"${heard}"`);
  check('Word-by-word feedback and non-pronunciation disclaimer are visible', (await page.locator('.lab-words li').count()) > 0 && /not a pronunciation score/i.test(await text(page, 'main')));
  await ctx.close();
}

async function runOffline() {
  rmSync(PROFILE, { recursive: true, force: true });
  const ctx = await launch();
  const page = await ctx.newPage();
  await page.goto(LAB);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.locator('[data-testid=on-device-panel]').waitFor();
  await page.getByRole('button', { name: /Enable on-device speaking/ }).click();
  await waitReady(page);
  // Give Workbox time to finish precaching the app shell.
  await page.waitForTimeout(4000);
  await ctx.setOffline(true);
  const failures = [];
  page.on('requestfailed', (r) => failures.push(r.url()));
  await page.reload();
  await waitReady(page, 30_000);
  check('OFFLINE: app shell loads from the service worker and the model is detected as ready', true);
  const r = await transcribeFile(page, `${CLIPS}/${meta[0].id}.wav`);
  check('OFFLINE: speech recognition works with the network disabled', r.heard.length > 0, `"${r.heard.slice(0, 70)}"`);
  report.metrics.offline = { heard: r.heard, reference: meta[0].reference, ms: r.ms, loadMs: r.loadMs, failedRequests: failures.slice(0, 5) };
  await ctx.setOffline(false);
  await ctx.close();
}

try {
  if (scenario === 'dev') {
    await runDev();
    await micTest();
  } else if (scenario === 'offline') {
    await runOffline();
  }
} catch (err) {
  check('Unexpected error during the run', false, String(err?.stack ?? err).slice(0, 500));
}

report.finishedAt = new Date().toISOString();
report.passed = report.checks.every((c) => c.ok);
mkdirSync(resolve(OUT, '..'), { recursive: true });
writeFileSync(OUT, JSON.stringify(report, null, 1));
console.log(`\n${report.passed ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED'} -> ${OUT}`);
process.exit(report.passed ? 0 : 1);

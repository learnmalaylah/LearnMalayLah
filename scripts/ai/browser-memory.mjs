#!/usr/bin/env node
/**
 * Memory profile of the on-device Speaking Lab in real Chrome (headless, cloud VM; not a phone).
 *
 * Samples resident memory (RSS, via `ps`) per Chrome process type at every stage, so the cost can
 * be attributed to: the browser process, the renderer (page + Web Worker + WebAssembly heap), the
 * GPU process and utility processes. Also runs repeated recognitions to detect leaks, and checks
 * that leaving the Lab releases the worker.
 *
 * Usage: TAG=before BASE_URL=http://localhost:5173 CLIPS=/tmp/clips node scripts/ai/browser-memory.mjs
 * Output: ai/results/browser-memory-<TAG>.json
 */
import { execSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const TAG = process.env.TAG ?? 'run';
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173';
const CLIPS = process.env.CLIPS ?? '/tmp/clips';
const REPEATS = Number(process.env.REPEATS ?? 24);
const PROFILE = `/tmp/lml-mem-profile-${TAG}`;
const OUT = process.env.OUT ?? `ai/results/browser-memory-${TAG}.json`;
const LAB = `${BASE_URL}/#/lab/speaking`;

const meta = JSON.parse(readFileSync(`${CLIPS}/meta.json`, 'utf8')).sort((a, b) => a.audio_s - b.audio_s);
const pick = [meta[0], meta[Math.floor(meta.length / 2)], meta[meta.length - 1]];

function sample() {
  const lines = execSync(`ps -eo rss,args | grep -- "user-data-dir=${PROFILE}" | grep -v grep || true`).toString().split('\n').filter(Boolean);
  const by = { browser: 0, renderer: 0, gpu: 0, utility: 0, other: 0 };
  for (const l of lines) {
    const rss = Number(l.trim().split(/\s+/)[0]) / 1024;
    const m = l.match(/--type=([a-z-]+)/);
    const t = !m ? 'browser' : m[1] === 'renderer' ? 'renderer' : m[1] === 'gpu-process' ? 'gpu' : m[1] === 'utility' ? 'utility' : 'other';
    by[t] += rss;
  }
  const total = Object.values(by).reduce((a, b) => a + b, 0);
  return { total: Math.round(total), ...Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round(v)])), renderers: lines.filter((l) => /--type=renderer/.test(l)).length };
}

const stages = [];
const mark = async (name, extra = {}) => {
  await new Promise((r) => setTimeout(r, 1500));
  const s = { stage: name, ...sample(), ...extra };
  stages.push(s);
  console.log(JSON.stringify(s));
};

rmSync(PROFILE, { recursive: true, force: true });
const context = await chromium.launchPersistentContext(PROFILE, {
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
  viewport: { width: 390, height: 844 },
  serviceWorkers: 'allow',
});
const page = await context.newPage();
if (process.env.TUNING) await page.addInitScript(`globalThis.__LML_ASR_TUNING__ = ${process.env.TUNING};`);
await page.goto(`${BASE_URL}/#/`);
await mark('blank app (home page)');
await page.goto(LAB);
await page.getByRole('button', { name: /Enable on-device speaking/ }).waitFor({ timeout: 30_000 });
await mark('lab page open, nothing downloaded');
await page.getByRole('button', { name: /Enable on-device speaking/ }).click();
await page.locator('[data-testid=on-device-ready]').waitFor({ timeout: 240_000 });
await mark('model downloaded and cached (worker not started yet)');

const times = [];
async function once(clip) {
  const box = page.getByRole('checkbox');
  if (!(await box.isChecked())) await box.check();
  await page.locator('input[type=file]').setInputFiles(`${CLIPS}/${clip.id}.wav`);
  await page.locator('.lab-meta').waitFor({ timeout: 120_000 });
  const m = (await page.locator('.lab-meta').textContent()) ?? '';
  const ms = Number((m.match(/took (\d+) ms/) ?? [])[1] ?? NaN);
  const loadMs = Number((m.match(/model load (\d+) ms/) ?? [])[1] ?? NaN);
  await page.getByRole('button', { name: 'Try again' }).click();
  return { ms, loadMs, audio: clip.audio_s };
}

const first = await once(pick[1]);
await mark('after first recognition (model loaded in worker)', { loadMs: first.loadMs, firstMs: first.ms });
const curve = [];
for (let i = 0; i < REPEATS; i++) {
  const r = await once(pick[i % 3]);
  times.push(r);
  if ((i + 1) % 6 === 0) {
    await mark(`after ${i + 1} more recognitions`);
    curve.push({ n: i + 1, total: stages[stages.length - 1].total, renderer: stages[stages.length - 1].renderer });
  }
}
await page.goto(`${BASE_URL}/#/`);
await mark('left the Lab (worker should be released)');
await page.goto(LAB);
await page.getByRole('button', { name: /Delete downloaded model/ }).waitFor({ timeout: 30_000 });
await page.getByRole('button', { name: /Delete downloaded model/ }).click();
await page.getByRole('button', { name: /Enable on-device speaking/ }).waitFor({ timeout: 30_000 });
await mark('model deleted');
await context.close();

const byLen = (a) => times.filter((t) => Math.abs(t.audio - a) < 0.01).map((t) => t.ms);
const report = {
  tag: TAG,
  tuning: process.env.TUNING ? JSON.parse(process.env.TUNING) : 'defaults',
  baseUrl: BASE_URL,
  startedAt: new Date().toISOString(),
  note: 'Headless Chrome on a Linux cloud VM; RSS from ps. Not a phone.',
  clips: pick.map((c) => ({ id: c.id, audio_s: c.audio_s })),
  stages,
  leakCurve: curve,
  repeatedInference: {
    n: times.length,
    medianMs: times.map((t) => t.ms).sort((a, b) => a - b)[Math.floor(times.length / 2)],
    perClipMs: Object.fromEntries(pick.map((c) => [`${c.audio_s}s`, byLen(c.audio_s)])),
  },
};
writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log('wrote', OUT);

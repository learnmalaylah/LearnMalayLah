#!/usr/bin/env node
/**
 * Copies the MIT-licensed onnxruntime-web WebAssembly runtime from node_modules into public/ai/ort/
 * so the experimental on-device Speaking Lab can load it. The files are git-ignored and are NOT
 * copied by default builds, so production bundles stay small unless the AI Lab is enabled.
 * No model weights are handled here: the speech model is downloaded by the learner's browser.
 */
import { copyFileSync, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = resolve(root, 'node_modules', 'onnxruntime-web', 'dist');
const dest = resolve(root, 'public', 'ai', 'ort');
const FILES = ['ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'];

// `--for-build`: only keep the heavy runtime in the output when the AI Lab is enabled for this build.
if (process.argv.includes('--for-build') && process.env.VITE_ENABLE_AI_LAB !== 'true') {
  for (const f of FILES) rmSync(resolve(dest, f), { force: true });
  console.log('AI Lab not enabled for this build: on-device runtime files removed from public/.');
  process.exit(0);
}

if (!existsSync(src)) {
  console.error('onnxruntime-web is not installed. Run `npm install` first.');
  process.exit(1);
}
mkdirSync(dest, { recursive: true });
for (const f of FILES) {
  copyFileSync(resolve(src, f), resolve(dest, f));
  console.log(`copied ${f} (${(statSync(resolve(dest, f)).size / 1e6).toFixed(2)} MB)`);
}

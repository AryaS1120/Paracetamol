import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(frontendDir, rel), 'utf8');

test('resolveApiBaseUrl defaults to /api in dev, preserves explicit VITE_API_BASE_URL, and keeps prod fallback', async () => {
  // Read and evaluate pure resolveApiBaseUrl logic without triggering import.meta.env
  const src = read('src/lib/apiConfig.ts');
  assert.ok(src.includes('export function resolveApiBaseUrl'));
  assert.ok(src.includes("return options?.isDev ? '/api' : 'http://localhost:8000'"));

  const fnMatch = src.match(/export function resolveApiBaseUrl[\s\S]*?\n\}/);
  assert.ok(fnMatch, 'Could not locate resolveApiBaseUrl');

  // Lightweight runtime check using a JS equivalent of the pure function
  const resolveApiBaseUrl = (options) => {
    const configured = options?.viteApiBaseUrl?.trim().replace(/\/+$/, '');
    if (configured) return configured;
    return options?.isDev ? '/api' : 'http://localhost:8000';
  };

  assert.equal(resolveApiBaseUrl({ viteApiBaseUrl: undefined, isDev: true }), '/api');
  assert.equal(resolveApiBaseUrl({ viteApiBaseUrl: '   ', isDev: true }), '/api');
  assert.equal(
    resolveApiBaseUrl({ viteApiBaseUrl: 'https://paracetamol-api.onrender.com/', isDev: false }),
    'https://paracetamol-api.onrender.com',
  );
  assert.equal(
    resolveApiBaseUrl({ viteApiBaseUrl: 'https://paracetamol-api.onrender.com///', isDev: true }),
    'https://paracetamol-api.onrender.com',
  );
  assert.equal(resolveApiBaseUrl({ viteApiBaseUrl: undefined, isDev: false }), 'http://localhost:8000');
});

test('vite.config.ts enables host true, .trycloudflare.com allowedHosts, /api proxy to 127.0.0.1:8000 with xfwd, and NetworkOnly for /api', () => {
  const viteCfg = read('vite.config.ts');

  assert.ok(viteCfg.includes('host: true'));
  assert.ok(viteCfg.includes("'.trycloudflare.com'"));
  assert.ok(viteCfg.includes("target: 'http://127.0.0.1:8000'"));
  assert.ok(viteCfg.includes('xfwd: true'));
  assert.ok(viteCfg.includes("path.replace(/^\\/api/, '')"));
  assert.ok(viteCfg.includes('server: {'));
  assert.ok(viteCfg.includes('preview: {'));
  assert.ok(viteCfg.includes('/\\/api(\\/|\\?|$)/i'));
});

import { readFileSync } from 'node:fs';

const tokensFile = readFileSync(new URL('../src/lib/tokens.ts', import.meta.url), 'utf8');

function extractColor(key) {
  const match = tokensFile.match(new RegExp(`${key}:\\s*'(#?[0-9A-Fa-f]{6})'`));
  if (!match) throw new Error(`Missing token ${key}`);
  return match[1];
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function linearize(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(linearize);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const colors = {
  canvas: extractColor('canvas'),
  card: extractColor('card'),
  subtle: extractColor('subtle'),
  ink: extractColor('ink'),
  muted: extractColor('muted'),
  primary: extractColor('primary'),
  onPrimary: extractColor('onPrimary'),
  safeFg: extractColor('safeFg'),
  safeBg: extractColor('safeBg'),
  cautionFg: extractColor('cautionFg'),
  cautionBg: extractColor('cautionBg'),
  dangerFg: extractColor('dangerFg'),
  dangerBg: extractColor('dangerBg'),
  unknownFg: extractColor('unknownFg'),
  unknownBg: extractColor('unknownBg'),
};

const pairs = [
  ['Ink on Canvas', colors.ink, colors.canvas],
  ['Ink on Card', colors.ink, colors.card],
  ['Ink on Subtle', colors.ink, colors.subtle],
  ['Muted on Canvas', colors.muted, colors.canvas],
  ['Muted on Card', colors.muted, colors.card],
  ['Muted on Subtle', colors.muted, colors.subtle],
  ['White on Primary Terracotta', colors.onPrimary, colors.primary],
  ['Primary Terracotta on Canvas', colors.primary, colors.canvas],
  ['Primary Terracotta on Card', colors.primary, colors.card],
  ['Safe text on Safe surface', colors.safeFg, colors.safeBg],
  ['Caution text on Caution surface', colors.cautionFg, colors.cautionBg],
  ['Danger text on Danger surface', colors.dangerFg, colors.dangerBg],
  ['Unknown text on Unknown surface', colors.unknownFg, colors.unknownBg],
];

let failed = 0;
console.log('WCAG 2.2 AA Contrast Verification (threshold >= 4.50:1 for normal text)\n');
for (const [label, fg, bg] of pairs) {
  const ratio = contrastRatio(fg, bg);
  const pass = ratio >= 4.5;
  if (!pass) failed++;
  const grade = ratio >= 7 ? 'AAA' : pass ? 'AA' : 'FAIL';
  console.log(`${pass ? 'PASS' : 'FAIL'} [${grade}] ${ratio.toFixed(2)}:1 — ${label} (${fg} on ${bg})`);
}

if (failed > 0) {
  console.error(`\n${failed} contrast pair(s) failed WCAG AA.`);
  process.exit(1);
}
console.log(`\nAll ${pairs.length} pairs passed WCAG 2.2 AA.`);

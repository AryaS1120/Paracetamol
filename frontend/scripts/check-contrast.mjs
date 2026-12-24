import { readFileSync } from 'node:fs';

const tokensFile = readFileSync(new URL('../src/lib/tokens.ts', import.meta.url), 'utf8');

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function rgbToHex([r, g, b]) {
  const toByte = (v) =>
    Math.round(Math.max(0, Math.min(1, v)) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

function blendOver(fgHex, alpha, bgHex) {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  return rgbToHex([
    fg[0] * alpha + bg[0] * (1 - alpha),
    fg[1] * alpha + bg[1] * (1 - alpha),
    fg[2] * alpha + bg[2] * (1 - alpha),
  ]);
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

function extractPalette(blockName) {
  const blockMatch =
    blockName === 'standard'
      ? tokensFile.match(/colors:\s*\{([\s\S]*?)\}/)
      : tokensFile.match(/HIGH_CONTRAST_COLORS\s*=\s*\{([\s\S]*?)\}/);
  if (!blockMatch) throw new Error(`Missing palette block ${blockName}`);
  const block = blockMatch[1];
  const get = (key) => {
    const match = block.match(new RegExp(`${key}:\\s*'(#?[0-9A-Fa-f]{6})'`));
    if (!match) throw new Error(`Missing token ${key} in ${blockName}`);
    return match[1];
  };
  return {
    canvas: get('canvas'),
    card: get('card'),
    subtle: get('subtle'),
    lightTeal: get('lightTeal'),
    softBlueTint: get('softBlueTint'),
    seaGreenTint: get('seaGreenTint'),
    deepTeal: get('deepTeal'),
    ink: get('ink'),
    muted: get('muted'),
    primary: get('primary'),
    onPrimary: get('onPrimary'),
    accentTeal: get('accentTeal'),
    accentTealText: get('accentTealText'),
    accentTealFrost: get('accentTealFrost'),
    accentTealOnDark: get('accentTealOnDark'),
    seaGreen: get('seaGreen'),
    safeFg: get('safeFg'),
    safeBg: get('safeBg'),
    cautionFg: get('cautionFg'),
    cautionBg: get('cautionBg'),
    dangerFg: get('dangerFg'),
    dangerBg: get('dangerBg'),
    unknownFg: get('unknownFg'),
    unknownBg: get('unknownBg'),
  };
}

function buildPairs(colors, includeStandardExtras) {
  const pairs = [
    ['Ink on White Base', colors.ink, colors.canvas],
    ['Ink on Pale Mint', colors.ink, colors.subtle],
    ['Ink on Light Teal', colors.ink, colors.lightTeal],
    ['Ink on Soft Blue Tint', colors.ink, colors.softBlueTint],
    ['Ink on Sea Green Tint', colors.ink, colors.seaGreenTint],
    ['Muted on White Base', colors.muted, colors.canvas],
    ['Muted on Pale Mint', colors.muted, colors.subtle],
    ['Muted on Light Teal', colors.muted, colors.lightTeal],
    ['Muted on Soft Blue Tint', colors.muted, colors.softBlueTint],
    ['Muted on Sea Green Tint', colors.muted, colors.seaGreenTint],
    ['White on Accent Teal', colors.onPrimary, colors.primary],
    ['Accent Teal on White Base', colors.accentTeal, colors.canvas],
    ['Accent Teal on Pale Mint', colors.accentTeal, colors.subtle],
    ['Accent Teal Text on Light Teal', colors.accentTealText, colors.lightTeal],
    ['Accent Teal Text on Soft Blue Tint', colors.accentTealText, colors.softBlueTint],
    ['Accent Teal Text on Sea Green Tint', colors.accentTealText, colors.seaGreenTint],
    ['White on Deep Teal', colors.onPrimary, colors.deepTeal],
    ['Pale Mint on Deep Teal', colors.subtle, colors.deepTeal],
    ['Mint Accent on Deep Teal', colors.accentTealOnDark, colors.deepTeal],
    ['Safe text on Safe surface', colors.safeFg, colors.safeBg],
    ['Caution text on Caution surface', colors.cautionFg, colors.cautionBg],
    ['Danger text on Danger surface', colors.dangerFg, colors.dangerBg],
    ['Unknown text on Unknown surface', colors.unknownFg, colors.unknownBg],
  ];

  if (includeStandardExtras) {
    // Sea green pill fill uses ink text only;
    // Frosted white navbar (0.75 white over #000000 and #0B4F5C);
    // Hero frosted panel (0.65 white over worst-case #000000 photo pixel) for Ink and Frosted Accent Teal;
    // Floating glass cards (0.72 white over worst-case #000000 and Deep Teal / mid-tone app blob).
    const frostedNavBlack = blendOver(colors.canvas, 0.75, '#000000');
    const frostedNavDeepTeal = blendOver(colors.canvas, 0.75, colors.deepTeal);
    const heroFrostedBlack = blendOver(colors.canvas, 0.65, '#000000');
    const glassCardBlack = blendOver(colors.canvas, 0.72, '#000000');
    const glassCardDeepTeal = blendOver(colors.canvas, 0.72, colors.deepTeal);
    const appBlobMidTone = blendOver(colors.primary, 0.25, colors.lightTeal);
    const glassCardAppBlob = blendOver(colors.canvas, 0.72, appBlobMidTone);
    pairs.push(
      ['Ink on Sea Green surface', colors.ink, colors.seaGreen],
      ['Frosted navbar (0.75 white over #000000) — Ink', colors.ink, frostedNavBlack],
      ['Frosted navbar (0.75 white over Deep Teal) — Ink', colors.ink, frostedNavDeepTeal],
      ['Hero frosted panel (0.65 white over #000000) — Ink', colors.ink, heroFrostedBlack],
      ['Hero frosted panel (0.65 white over #000000) — Accent Teal', colors.accentTealFrost, heroFrostedBlack],
      ['Floating glass card (0.72 white over #000000) — Ink', colors.ink, glassCardBlack],
      ['Floating glass card (0.72 white over Deep Teal) — Ink', colors.ink, glassCardDeepTeal],
      ['Floating glass card (0.72 white over Deep Teal) — Muted', colors.muted, glassCardDeepTeal],
      ['Floating glass card (0.72 white over mid-tone app blob) — Ink', colors.ink, glassCardAppBlob],
      ['Floating glass card (0.72 white over mid-tone app blob) — Muted', colors.muted, glassCardAppBlob],
      ['Floating glass card (0.72 white over mid-tone app blob) — Accent Teal Text', colors.accentTealText, glassCardAppBlob],
    );
  }
  return pairs;
}

function runCheck(title, palette, minRatio, includeStandardExtras) {
  const pairs = buildPairs(palette, includeStandardExtras);
  let failed = 0;
  console.log(`\n${title} (threshold >= ${minRatio.toFixed(2)}:1)\n`);
  for (const [label, fg, bg] of pairs) {
    const ratio = contrastRatio(fg, bg);
    const pass = ratio >= minRatio;
    if (!pass) failed++;
    const grade = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'FAIL';
    console.log(`${pass ? 'PASS' : 'FAIL'} [${grade}] ${ratio.toFixed(2)}:1 — ${label} (${fg} on ${bg})`);
  }
  return { failed, count: pairs.length };
}

const std = runCheck('Standard Mode — WCAG 2.2 AA', extractPalette('standard'), 4.5, true);
const hc = runCheck('High-Contrast Mode — WCAG 2.2 AAA', extractPalette('high'), 7.0, false);

if (std.failed > 0 || hc.failed > 0) {
  console.error(`\nContrast check failed: standard=${std.failed}, high-contrast=${hc.failed}.`);
  process.exit(1);
}
console.log(`\nAll ${std.count} standard (AA) and ${hc.count} high-contrast (AAA) pairs passed.`);

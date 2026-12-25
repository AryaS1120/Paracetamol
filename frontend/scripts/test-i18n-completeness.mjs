import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { EN_UI_STRING_KEYS } from '../src/i18n/en.ts';
import { HI_STRINGS, HI_UI_STRINGS } from '../src/i18n/hi.ts';
import { MR_STRINGS, MR_UI_STRINGS } from '../src/i18n/mr.ts';
import { translateUiText } from '../src/i18n/translateUi.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '..');
const srcDir = path.join(frontendDir, 'src');
const read = (rel) => fs.readFileSync(path.join(frontendDir, rel), 'utf8');

const SKIP_FILES = new Set([
  'pages/AllPage.tsx',
  'pages/StepPlaceholders.tsx',
  'components/layout/ProfileSwitcherBar.tsx',
]);

// Explicitly allowed non-translated proper nouns, medicine names, cities, acronyms, and sample values
const ALLOWED_ENGLISH_TERMS = new Set([
  'Paracetamol',
  'Warfarin',
  'Warfarin 2 mg',
  'Ibuprofen',
  'Dolo 650',
  'Crocin',
  'Calpol',
  'Amlodipine',
  'Amlodipine 5 mg',
  'Amoxicillin',
  'Shelcal 500',
  'Cetirizine 10 mg',
  'Salbutamol',
  'Montelukast 5 mg',
  'Vitamin D3 60K',
  'Metformin',
  'Atorvastatin',
  'Aspirin',
  'Zorblax',
  'Pune',
  'Mumbai',
  'Nashik',
  'Nagpur',
  'Bengaluru',
  'Hyderabad',
  'Delhi',
  'Chennai',
  'Kolkata',
  'Sunita Deshmukh',
  'Sunita (Aaji)',
  'Rohan Deshmukh',
  'Aarav Deshmukh',
  'Aaji',
  'Rohan',
  'Aarav',
  'Dr. Ananya Gokhale',
  'Dr. Arvind Kulkarni',
  'Dr. Priya Sawant',
  'Dr. Farhan Qureshi',
  'Dr. Snehal Joshi',
  'Dr. Vivek Patwardhan',
  'English',
  'Hindi',
  'Marathi',
  'Bengali',
  'Telugu',
  'Tamil',
  'Gujarati',
  'Kannada',
  'Malayalam',
  'Punjabi',
  'English, Marathi, Hindi',
  'English, Hindi, Marathi',
  'Marathi, Hindi, English',
  'English, Marathi',
  'English, Hindi',
  'Supabase',
  'OpenStreetMap',
  'Leaflet',
  'Jitsi',
  'Tele-MANAS',
  'PDF',
  'CSV',
  'JPG',
  'PNG',
  'WebP',
  'PWA',
  'IST',
  'ABHA',
  'PM-JAY',
  'CGHS',
  'ESIC',
  'WHO',
  'NHM',
  'AI',
  'BP',
  'SpO2',
  'mmHg',
  'mg/dL',
  'bpm',
  'DELETE',
  'Crocin, Ibuprofen, Amoxicillin',
  'Penicillin (rash)',
  'e.g. +91 98200 00000',
  'Dr. Meera Kulkarni',
  'MMC-2018-45120',
  'name@example.com',
  '1-0-1',
  '1-1-1',
]);

const UI_ATTRS = new Set(['placeholder', 'aria-label', 'title']);
const UI_KEYS = new Set([
  'label',
  'title',
  'homeTitle',
  'heading',
  'description',
  'summary',
  'detail',
  'subtitle',
  'placeholder',
  'send',
  'sending',
  'clear',
  'sessionNote',
  'samplesLabel',
  'samples',
  'relationship',
  'sharingSummary',
  'mode',
  'speciality',
  'statusNote',
  'error',
  'message',
  'empty',
  'in_person',
  'online',
  'both',
  'emergency',
  'see_doctor_today',
  'see_doctor_soon',
  'general_information',
  'pending',
  'accepted',
  'declined',
  'cancelled',
  'reschedule_suggested',
  'completed',
  'clinic',
  'follow_up',
]);

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function isUserFacingEnglishCandidate(raw) {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (!s || s.length < 2) return false;
  if (ALLOWED_ENGLISH_TERMS.has(s)) return false;
  if (!/[A-Za-z]{2,}/.test(s)) return false;
  if (/[\u0900-\u0DFF]/.test(s)) return false;
  if (/^(https?:|mailto:|tel:|sms:|\/|#|\.|--|\$|&[a-z]+;)/.test(s)) return false;
  if (/^[a-z0-9_.-]+$/.test(s) && /[-_./]/.test(s)) return false;
  if (/\b(flex|grid|rounded-|bg-|text-|border-|min-h-|max-w-|space-y-|gap-|px-|py-|mt-|mb-|sm:|md:|lg:|print:|hover:|focus:)/.test(s)) return false;
  if (/^[A-Z0-9_]+$/.test(s) && s.length <= 16 && !/^(ON TIME|MISSED|TODAY|SOS|MON|TUE|WED|THU|FRI|SAT|SUN)$/.test(s)) return false;
  if (/^(POST|GET|PUT|DELETE|PATCH|application|text|image|utf-8|noreferrer|noopener|polite|assertive|status|dialog|button|submit|search|email|password|checkbox|radio|number|date|time|tel|file|hidden|auto|none|true|false|null|undefined|object|string|function|en|hi|mr|bn|te|ta|gu|kn|ml|pa|all|any|asc|desc|low|medium|high|normal|large|standard|patient|caregiver|doctor|admin|guest|demo|ok|error|info|warn|taken|missed|snoozed|skipped|pending|approved|rejected|accepted|declined|cancelled|completed|in_person|online|both|clinic|follow_up|female|male|non_binary|not_specified|blood_pressure|blood_sugar|weight|heart_rate|oxygen|temperature|morning|afternoon|evening|night|red|yellow|green|grey|safe|caution|danger|unknown|neutral|database|backend|auth|ai|scan|chat)$/i.test(s)) return false;
  if (/^\d{1,2}:\d{2}\s*(AM|PM)$/i.test(s)) return false;
  if (/^[A-Za-z]$/.test(s)) return false;
  return true;
}

function extractPageStrings(file) {
  const code = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(
    file,
    code,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const found = new Set();

  function add(val) {
    const clean = val.replace(/\s+/g, ' ').trim();
    if (isUserFacingEnglishCandidate(clean)) found.add(clean);
  }

  function visit(node) {
    if (ts.isJsxText(node)) {
      add(node.getText(sf));
    } else if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(sf);
      if (UI_ATTRS.has(name) && node.initializer) {
        if (ts.isStringLiteral(node.initializer)) add(node.initializer.text);
        else if (
          ts.isJsxExpression(node.initializer) &&
          node.initializer.expression &&
          ts.isStringLiteral(node.initializer.expression)
        ) {
          add(node.initializer.expression.text);
        }
      }
    } else if (ts.isJsxExpression(node) && node.expression) {
      if (ts.isJsxAttribute(node.parent) && node.parent.name.getText(sf) === 'className') return;
      if (ts.isStringLiteral(node.expression) || ts.isNoSubstitutionTemplateLiteral(node.expression)) {
        add(node.expression.text);
      } else if (ts.isConditionalExpression(node.expression)) {
        if (ts.isStringLiteral(node.expression.whenTrue)) add(node.expression.whenTrue.text);
        if (ts.isStringLiteral(node.expression.whenFalse)) add(node.expression.whenFalse.text);
      }
    } else if (ts.isPropertyAssignment(node)) {
      const propName = node.name.getText(sf).replace(/['"]/g, '');
      if (UI_KEYS.has(propName)) {
        if (ts.isStringLiteral(node.initializer) || ts.isNoSubstitutionTemplateLiteral(node.initializer)) {
          add(node.initializer.text);
        } else if (ts.isArrayLiteralExpression(node.initializer)) {
          for (const el of node.initializer.elements) {
            if (ts.isStringLiteral(el)) add(el.text);
          }
        }
      }
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression.getText(sf);
      if (/(setError|setErrorMsg|setStatusMsg|setInfoMsg|setSavedNotice|setNotice|setFeedback|announce)$/.test(callee)) {
        for (const arg of node.arguments) {
          if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) add(arg.text);
          if (ts.isConditionalExpression(arg)) {
            if (ts.isStringLiteral(arg.whenTrue)) add(arg.whenTrue.text);
            if (ts.isStringLiteral(arg.whenFalse)) add(arg.whenFalse.text);
          }
        }
      }
    } else if (ts.isReturnStatement(node) && node.expression && file.endsWith('plainErrors.ts')) {
      if (ts.isStringLiteral(node.expression) || ts.isNoSubstitutionTemplateLiteral(node.expression)) {
        add(node.expression.text);
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  return [...found];
}

test('no page or component leaves an untranslated English string when Hindi or Marathi is selected', () => {
  const files = [
    ...walk(path.join(srcDir, 'pages')),
    ...walk(path.join(srcDir, 'components')),
    path.join(srcDir, 'lib/plainErrors.ts'),
  ].filter((f) => !SKIP_FILES.has(path.relative(srcDir, f).replace(/\\/g, '/')));

  const untranslatedHi = [];
  const untranslatedMr = [];

  for (const file of files) {
    const rel = path.relative(srcDir, file).replace(/\\/g, '/');
    const strings = extractPageStrings(file);
    for (const s of strings) {
      const hiOut = translateUiText(s, 'hi');
      const mrOut = translateUiText(s, 'mr');
      if (hiOut === s || !/[\u0900-\u097F]/.test(hiOut)) {
        untranslatedHi.push(`${rel}: ${JSON.stringify(s)}`);
      }
      if (mrOut === s || !/[\u0900-\u097F]/.test(mrOut)) {
        untranslatedMr.push(`${rel}: ${JSON.stringify(s)}`);
      }
    }
  }

  assert.equal(
    untranslatedHi.length,
    0,
    `Found ${untranslatedHi.length} untranslated Hindi strings:\n${untranslatedHi.slice(0, 20).join('\n')}`,
  );
  assert.equal(
    untranslatedMr.length,
    0,
    `Found ${untranslatedMr.length} untranslated Marathi strings:\n${untranslatedMr.slice(0, 20).join('\n')}`,
  );
});

test('HI_UI_STRINGS and MR_UI_STRINGS match EN_UI_STRING_KEYS 1:1 with Devanagari text and keep medicine names in English', () => {
  assert.ok(EN_UI_STRING_KEYS.length >= 1000, 'Expected full-app UI string catalog');
  assert.equal(Object.keys(HI_UI_STRINGS).length, EN_UI_STRING_KEYS.length);
  assert.equal(Object.keys(MR_UI_STRINGS).length, EN_UI_STRING_KEYS.length);

  // Medicine names stay in English inside translated dynamic and static strings
  const hiNext = translateUiText('Next: Dolo 650 at 1:30 PM', 'hi');
  const mrNext = translateUiText('Next: Dolo 650 at 1:30 PM', 'mr');
  assert.ok(hiNext.includes('Dolo 650') && /[\u0900-\u097F]/.test(hiNext));
  assert.ok(mrNext.includes('Dolo 650') && /[\u0900-\u097F]/.test(mrNext));

  const hiConfirm = translateUiText('Confirm Warfarin', 'hi');
  const mrConfirm = translateUiText('Confirm Warfarin', 'mr');
  assert.ok(hiConfirm.includes('Warfarin') && /[\u0900-\u097F]/.test(hiConfirm));
  assert.ok(mrConfirm.includes('Warfarin') && /[\u0900-\u097F]/.test(mrConfirm));

  const hiCount = translateUiText('Saved medicines (2)', 'hi');
  const mrCount = translateUiText('Saved medicines (2)', 'mr');
  assert.ok(hiCount.includes('(2)') && /[\u0900-\u097F]/.test(hiCount));
  assert.ok(mrCount.includes('(2)') && /[\u0900-\u097F]/.test(mrCount));
});

test('Hindi and Marathi safety & emergency translations keep the Draft translation, not yet reviewed notice and persist without reload', () => {
  assert.equal(HI_STRINGS.safetyTranslationReviewed, false);
  assert.equal(MR_STRINGS.safetyTranslationReviewed, false);
  assert.ok(/Draft translation, not yet reviewed/i.test(HI_STRINGS.draftTranslationNotice));
  assert.ok(/Draft translation, not yet reviewed/i.test(MR_STRINGS.draftTranslationNotice));

  const settingsSrc = read('src/context/AppSettingsContext.tsx');
  const appSrc = read('src/App.tsx');
  const cardSrc = read('src/pages/EmergencyCardPage.tsx');
  const chatSrc = read('src/components/landing/HealthChatbotSection.tsx');

  assert.ok(settingsSrc.includes("localStorage.setItem(STORAGE_LANG_KEY, language)"));
  assert.ok(appSrc.includes('<UiLanguageBridge />'));
  assert.ok(cardSrc.includes('t.draftTranslationNotice'));
  assert.ok(chatSrc.includes('Draft translation, not yet reviewed'));
});

test('GlobalChatbotWidget renders floating Ask a question button on every page with focus trap, Escape close, tab-bar clearance, and strict privacy isolation', () => {
  const appSrc = read('src/App.tsx');
  const widgetSrc = read('src/components/chat/GlobalChatbotWidget.tsx');

  assert.ok(appSrc.includes('<GlobalChatbotWidget />'));
  assert.ok(widgetSrc.includes('Ask a question'));
  assert.ok(widgetSrc.includes('role="dialog"'));
  assert.ok(widgetSrc.includes('aria-modal="true"'));
  assert.ok(widgetSrc.includes("event.key === 'Escape'"));
  assert.ok(widgetSrc.includes("event.key === 'Tab'"));
  assert.ok(
    widgetSrc.includes('env(safe-area-inset-bottom)'),
    'chat widget must keep safe-area bottom clearance',
  );
  assert.ok(widgetSrc.includes('never your medicines, doses, or'));

  // Privacy invariant: GlobalChatbotWidget must NEVER read medicines, doses, profile, or auth records
  assert.ok(!widgetSrc.includes('useDemoFamily'));
  assert.ok(!widgetSrc.includes('useDoseLogs'));
  assert.ok(!widgetSrc.includes('useSafetyCheck'));
  assert.ok(!widgetSrc.includes('useAuth'));
});

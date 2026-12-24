import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '..');

const scheduleSrc = fs.readFileSync(
  path.join(frontendDir, 'src', 'lib', 'prescriptionSchedule.ts'),
  'utf8',
);
const scanPageSrc = fs.readFileSync(
  path.join(frontendDir, 'src', 'pages', 'PrescriptionScanPage.tsx'),
  'utf8',
);
const doctorsPageSrc = fs.readFileSync(
  path.join(frontendDir, 'src', 'pages', 'DoctorsPage.tsx'),
  'utf8',
);

// Evaluate pure TypeScript schedule helpers cleanly via Node ESM strip-types or regex+unit checks.
// Let's import prescriptionSchedule.ts dynamically via Vite-compatible TS strip if supported,
// or compile quickly with typescript (which is installed in devDependencies).
import ts from 'typescript';

function loadTsModule(tsCode) {
  const transpiled = ts.transpileModule(tsCode, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('exports', 'module', transpiled);
  fn(mod.exports, mod);
  return mod.exports;
}

const scheduleMod = loadTsModule(scheduleSrc);

test('tablet-total calculator computes suggestions only when both frequency and duration are known', () => {
  const r1 = scheduleMod.calculateTabletTotalSuggestion('Morning and night (1-0-1)', '5 days');
  assert.ok(r1);
  assert.equal(r1.totalTablets, 10);
  assert.equal(r1.formattedTotal, '10 tablets');

  const r2 = scheduleMod.calculateTabletTotalSuggestion('1-1-1', '7 days');
  assert.ok(r2);
  assert.equal(r2.totalTablets, 21);

  const r3 = scheduleMod.calculateTabletTotalSuggestion('0.5-0-0.5', '2 weeks');
  assert.ok(r3);
  assert.equal(r3.totalTablets, 14);

  // Missing duration or frequency returns null (never invents a total)
  assert.equal(scheduleMod.calculateTabletTotalSuggestion('1-0-1', ''), null);
  assert.equal(scheduleMod.calculateTabletTotalSuggestion('', '5 days'), null);
});

test('tablet-total calculator leaves total blank for SOS, as needed, weekly, and alternate-day schedules', () => {
  const uncountableTimings = [
    'SOS',
    'SOS as needed',
    'As needed for pain',
    'PRN at night',
    'Once weekly',
    'Weekly on Sunday',
    '1 tablet per week',
    'Twice a week',
    'Alternate days',
    'Every alternate day at night',
    'Alternate days (1-0-0)',
    'Every other day',
    'QOD',
    'EOD',
    'Every 2 days',
    'Once a month',
    'Fortnightly',
    'Single dose stat',
  ];

  for (const timing of uncountableTimings) {
    assert.equal(
      scheduleMod.isUncountableFrequency(timing),
      true,
      `Expected uncountable frequency for "${timing}"`,
    );
    assert.equal(
      scheduleMod.calculateTabletTotalSuggestion(timing, '14 days'),
      null,
      `Calculator must leave total blank for "${timing}"`,
    );
  }
});

test('stripFormPrefix removes Tab., Cap., Syp., Inj., Tablet, Capsule without guessing', () => {
  assert.equal(scheduleMod.stripFormPrefix('Tab. Crocin'), 'Crocin');
  assert.equal(scheduleMod.stripFormPrefix('Cap. Amoxicillin'), 'Amoxicillin');
  assert.equal(scheduleMod.stripFormPrefix('Syp. Calpol'), 'Calpol');
  assert.equal(scheduleMod.stripFormPrefix('Inj. Heparin'), 'Heparin');
  assert.equal(scheduleMod.stripFormPrefix('Tablet Dolo 650'), 'Dolo 650');
  assert.equal(scheduleMod.stripFormPrefix('Capsule Amoxicillin'), 'Amoxicillin');
  assert.equal(scheduleMod.stripFormPrefix('Regorafen'), 'Regorafen');
});

test('schedule preview groups medicines chronologically and separates unscheduled items', () => {
  const preview = scheduleMod.buildSchedulePreview([
    {
      id: 'm1',
      medicineName: 'Crocin',
      strength: '650 mg',
      foodInstruction: 'After food',
      duration: '5 days',
      quantity: '10 tablets',
      reminderTimes: ['20:00', '08:00'],
    },
    {
      id: 'm2',
      medicineName: 'Ibuprofen',
      strength: '400 mg',
      foodInstruction: 'After dinner',
      duration: '3 days',
      quantity: '3 tablets',
      reminderTimes: ['20:00'],
    },
    {
      id: 'm3',
      medicineName: 'ORS',
      strength: '',
      foodInstruction: '',
      duration: '',
      quantity: '',
      reminderTimes: [],
    },
  ]);

  assert.equal(preview.timedGroups.length, 2);
  assert.equal(preview.timedGroups[0].time24, '08:00');
  assert.equal(preview.timedGroups[0].timeLabel, '8:00 AM');
  assert.equal(preview.timedGroups[0].entries.length, 1);

  assert.equal(preview.timedGroups[1].time24, '20:00');
  assert.equal(preview.timedGroups[1].timeLabel, '8:00 PM');
  assert.equal(preview.timedGroups[1].entries.length, 2);

  assert.equal(preview.unscheduled.length, 1);
  assert.equal(preview.unscheduled[0].medicineName, 'ORS');
});

test('follow-up booking link opens existing /app/appointments screen without auto-booking', () => {
  const url = scheduleMod.buildFollowUpBookingUrl(
    '2026-03-18',
    'Dr. Meenakshi Kulkarni',
    'Bring CBC report',
  );
  assert.ok(url.startsWith('/app/appointments?'));
  assert.ok(url.includes('visitType=follow_up'));
  assert.ok(url.includes('followUpDate=2026-03-18'));
  assert.ok(doctorsPageSrc.includes('No appointment has been booked yet'));
});

test('PrescriptionScanPage supports JPG/PNG/WebP/PDF, pasted text, editable check name, paper check tick box, Needs review, no fraud verdict, and no local storage of uploads', () => {
  assert.ok(scanPageSrc.includes('image/jpeg,image/png,image/webp,application/pdf'));
  assert.ok(scanPageSrc.includes('Paste prescription text'));
  assert.ok(scanPageSrc.includes('Name that will be checked against safety rules'));
  assert.ok(scanPageSrc.includes('Unmatched · will stay grey (never guessed)'));
  assert.ok(scanPageSrc.includes('Tablet total left blank'));
  assert.ok(scanPageSrc.includes('I checked each line against my paper prescription'));
  assert.ok(scanPageSrc.includes('Schedule preview before saving'));
  assert.ok(scanPageSrc.includes('Book a follow-up'));
  assert.ok(scanPageSrc.includes('Needs review'));
  assert.ok(scanPageSrc.includes('Tablet-total suggestion'));
  assert.ok(scanPageSrc.includes('Editable reminder times'));
  assert.ok(!/fraud|forged|counterfeit/i.test(scanPageSrc));
  // Uploads and pasted text are never persisted to browser storage or logged
  assert.ok(!/localStorage|sessionStorage|indexedDB|console\./.test(scanPageSrc));
});

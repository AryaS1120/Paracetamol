import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  buildDeviceCalendarStrip,
  computeLast30DaysLine,
  computeMonthlyOnTimeBars,
  computeStatusBreakdown,
  computeStreaks,
  computeTimeOfDayBars,
  filterLogsByRange,
  HISTORY_CHART_PALETTE,
} from '../src/lib/historyStats.ts';
import {
  getNoVoiceMessage,
  pickBestHumanVoice,
  splitIntoSentences,
} from '../src/lib/speechVoice.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(frontendDir, rel), 'utf8');

const FIXED_SAMPLE_LOGS = [
  // 2026-03-01 .. 2026-03-04: 4 consecutive all-taken days (best streak = 4)
  { doseId: 'd1', profileId: 'p1', medicineName: 'Amlodipine 5 mg', dateKey: '2026-03-01', status: 'taken', displayTime: '8:00 AM' },
  { doseId: 'd2', profileId: 'p1', medicineName: 'Dolo 650', dateKey: '2026-03-01', status: 'taken', displayTime: '1:30 PM' },
  { doseId: 'd1', profileId: 'p1', medicineName: 'Amlodipine 5 mg', dateKey: '2026-03-02', status: 'taken', displayTime: '8:00 AM' },
  { doseId: 'd1', profileId: 'p1', medicineName: 'Amlodipine 5 mg', dateKey: '2026-03-03', status: 'taken', displayTime: '8:00 AM' },
  { doseId: 'd1', profileId: 'p1', medicineName: 'Amlodipine 5 mg', dateKey: '2026-03-04', status: 'taken', displayTime: '8:00 AM' },
  // 2026-03-05: 1 missed breaks the streak
  { doseId: 'd1', profileId: 'p1', medicineName: 'Amlodipine 5 mg', dateKey: '2026-03-05', status: 'taken', displayTime: '8:00 AM' },
  { doseId: 'd3', profileId: 'p1', medicineName: 'Shelcal 500', dateKey: '2026-03-05', status: 'missed', displayTime: '6:30 PM' },
  // 2026-03-06: 1 skipped + 1 snoozed
  { doseId: 'd2', profileId: 'p1', medicineName: 'Dolo 650', dateKey: '2026-03-06', status: 'skipped', displayTime: '1:30 PM' },
  { doseId: 'd4', profileId: 'p1', medicineName: 'Warfarin 2 mg', dateKey: '2026-03-06', status: 'snoozed', displayTime: '9:00 PM' },
  // 2026-03-08 .. 2026-03-10: 3 consecutive all-taken days ending today (current streak = 3)
  { doseId: 'd1', profileId: 'p1', medicineName: 'Amlodipine 5 mg', dateKey: '2026-03-08', status: 'taken', displayTime: '8:00 AM' },
  { doseId: 'd1', profileId: 'p1', medicineName: 'Amlodipine 5 mg', dateKey: '2026-03-09', status: 'taken', displayTime: '8:00 AM' },
  { doseId: 'd1', profileId: 'p1', medicineName: 'Amlodipine 5 mg', dateKey: '2026-03-10', status: 'taken', displayTime: '8:00 AM' },
  // Older month (February 2026) for monthly and year filtering
  { doseId: 'd4', profileId: 'p1', medicineName: 'Warfarin 2 mg', dateKey: '2026-02-15', status: 'taken', displayTime: '9:00 PM' },
  { doseId: 'd4', profileId: 'p1', medicineName: 'Warfarin 2 mg', dateKey: '2026-02-16', status: 'missed', displayTime: '9:00 PM' },
];

test('computeStatusBreakdown calculates exact counts and on-time rate, and returns zeros for empty logs', () => {
  const stats = computeStatusBreakdown(FIXED_SAMPLE_LOGS);
  assert.equal(stats.taken, 10);
  assert.equal(stats.missed, 2);
  assert.equal(stats.skipped, 1);
  assert.equal(stats.snoozed, 1);
  assert.equal(stats.total, 14);
  assert.equal(stats.onTimePercent, Math.round((10 / 14) * 100));

  const empty = computeStatusBreakdown([]);
  assert.deepEqual(empty, {
    taken: 0,
    skipped: 0,
    snoozed: 0,
    missed: 0,
    total: 0,
    onTimePercent: 0,
  });
});

test('computeStreaks calculates current streak and best streak accurately including early-day grace', () => {
  const streaks = computeStreaks(FIXED_SAMPLE_LOGS, '2026-03-10');
  assert.equal(streaks.bestStreak, 4);
  assert.equal(streaks.currentStreak, 3);

  // If today is 2026-03-11 with no logs yet, streak ending yesterday (3) stays active
  const nextMorning = computeStreaks(FIXED_SAMPLE_LOGS, '2026-03-11');
  assert.equal(nextMorning.currentStreak, 3);
  assert.equal(nextMorning.bestStreak, 4);

  // If 2026-03-12 has no logs for 2026-03-11 or 2026-03-12, current streak resets to 0
  const afterGap = computeStreaks(FIXED_SAMPLE_LOGS, '2026-03-12');
  assert.equal(afterGap.currentStreak, 0);
  assert.equal(afterGap.bestStreak, 4);

  assert.deepEqual(computeStreaks([], '2026-03-10'), { currentStreak: 0, bestStreak: 0 });
});

test('filterLogsByRange, monthly bars, time-of-day bars, and last-30-days line never invent unlogged days', () => {
  const week = filterLogsByRange(FIXED_SAMPLE_LOGS, 'week', '2026-03-10'); // 2026-03-04 .. 2026-03-10
  assert.equal(week.length, 8);

  const month = filterLogsByRange(FIXED_SAMPLE_LOGS, 'month', '2026-03-10'); // last 30 days includes Feb 15 & 16
  assert.equal(month.length, 14);

  const months = computeMonthlyOnTimeBars(FIXED_SAMPLE_LOGS);
  assert.equal(months.length, 2);
  assert.equal(months[0].monthKey, '2026-02');
  assert.equal(months[0].onTimePercent, 50);
  assert.equal(months[1].monthKey, '2026-03');
  assert.equal(months[1].taken, 9);
  assert.equal(months[1].total, 12);
  assert.equal(months[1].onTimePercent, 75);

  const tod = computeTimeOfDayBars(FIXED_SAMPLE_LOGS, {
    d1: 'morning',
    d2: 'afternoon',
    d3: 'evening',
    d4: 'night',
  });
  assert.deepEqual(
    tod.map((b) => [b.period, b.taken, b.total]),
    [
      ['morning', 8, 8],
      ['afternoon', 1, 2],
      ['evening', 0, 1],
      ['night', 1, 3],
    ],
  );

  const line = computeLast30DaysLine(FIXED_SAMPLE_LOGS, '2026-03-10');
  assert.equal(line.length, 30);
  const unloggedDay = line.find((p) => p.dateKey === '2026-03-07');
  assert.equal(unloggedDay?.onTimePercent, null);
  const loggedDay = line.find((p) => p.dateKey === '2026-03-05');
  assert.equal(loggedDay?.onTimePercent, 50);
});

test('buildDeviceCalendarStrip uses real date and highlights today, and chart palette excludes safety colours', () => {
  const sampleDate = new Date(2026, 4, 15); // 15 May 2026
  const strip = buildDeviceCalendarStrip(sampleDate, 7, 3);
  assert.equal(strip.length, 7);
  assert.equal(strip[3].isToday, true);
  assert.equal(strip[3].dayNumber, 15);
  assert.equal(strip[3].monthShort, 'May');
  assert.equal(strip.filter((d) => d.isToday).length, 1);

  const safetyHexes = new Set(['#A8201A', '#B91C1C', '#8A5A00', '#B07A12', '#1E6B4B', '#2D6A4F', '#4A4F55', '#78716C']);
  for (const hex of Object.values(HISTORY_CHART_PALETTE)) {
    assert.ok(!safetyHexes.has(hex.toUpperCase()), `Non-safety chart palette must not use safety colour ${hex}`);
  }
});

test('read-aloud voice selection prefers Natural/Neural/Online/Enhanced/Google without gender bias and splits sentences cleanly', () => {
  const fakeVoices = [
    { name: 'Microsoft Ravi - English (India)', lang: 'en-IN' },
    { name: 'Microsoft Prabhat Online (Natural) - English (India)', lang: 'en-IN' },
    { name: 'Google हिन्दी', lang: 'hi-IN' },
    { name: 'Microsoft Madhur Online (Natural) - Hindi (India)', lang: 'hi-IN' },
    { name: 'Microsoft Manohar Online (Natural) - Marathi (India)', lang: 'mr-IN' },
  ];

  assert.equal(pickBestHumanVoice(fakeVoices, 'en')?.name, 'Microsoft Prabhat Online (Natural) - English (India)');
  assert.equal(pickBestHumanVoice(fakeVoices, 'hi')?.name, 'Microsoft Madhur Online (Natural) - Hindi (India)');
  assert.equal(pickBestHumanVoice(fakeVoices, 'mr')?.name, 'Microsoft Manohar Online (Natural) - Marathi (India)');
  assert.equal(pickBestHumanVoice([], 'hi'), null);
  assert.match(getNoVoiceMessage('hi'), /No Hindi voice on this device/);

  const sentences = splitIntoSentences('Hello Dr. Gokhale. Take Dolo 650 at 1:30 PM. Check with your pharmacist.');
  assert.equal(sentences.length, 3);
  assert.equal(sentences[0], 'Hello Dr. Gokhale.');
});

test('PageListenBar, Help Voice note, History route/nav, real dates, and privacy/doctor wiring are in place', () => {
  const navSrc = read('src/components/layout/navItems.ts');
  const appSrc = read('src/App.tsx');
  const shellSrc = read('src/components/layout/AppShell.tsx');
  const utilityBarSrc = read('src/components/layout/UtilityBar.tsx');
  const sheetsSrc = read('src/components/layout/UtilitySheets.tsx');
  const heroSrc = read('src/components/landing/HeroIllustration.tsx');
  const widgetsSrc = read('src/components/landing/HowItWorksWidgets.tsx');
  const todaySrc = read('src/pages/TodayPage.tsx');
  const reportsSrc = read('src/pages/ReportsPage.tsx');
  const historySrc = read('src/pages/HistoryPage.tsx');
  const privacySrc = read('src/pages/PrivacyPage.tsx');
  const doctorSrc = read('src/pages/DoctorDashboardPage.tsx');
  const speechSrc = read('src/lib/speech.ts');

  assert.ok(navSrc.includes("to: '/app/history'"));
  assert.ok(navSrc.includes("label: 'History'"));
  assert.ok(appSrc.includes('path="history"'));
  assert.ok(shellSrc.includes('<PageListenBar />'));
  assert.ok(heroSrc.includes('<PageListenBar'));
  assert.ok(!utilityBarSrc.includes('handleTopBarListen'));
  assert.ok(sheetsSrc.includes('Microsoft Edge often has more'));
  assert.ok(speechSrc.includes('utterance.rate = 0.9'));
  assert.ok(speechSrc.includes('utterance.pitch = 1.0'));

  // Real device dates and no invented hospital visits
  assert.ok(widgetsSrc.includes('buildDeviceCalendarStrip'));
  assert.ok(!widgetsSrc.includes('DEMO_YEARLY_HISTORY'));
  assert.ok(!reportsSrc.includes('DEMO_YEARLY_HISTORY'));
  assert.ok(todaySrc.includes('buildDeviceCalendarStrip'));
  assert.ok(todaySrc.includes('!isSignedInMode'));
  assert.ok(historySrc.includes('<PersonChooser'));
  assert.ok(historySrc.includes('<table'));
  assert.ok(privacySrc.includes('clearLocalDoseLogs()'));
  assert.ok(doctorSrc.includes('activeSnapshot.shareDoseLogs'));
});

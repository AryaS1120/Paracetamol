import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const reportsTsPath = path.resolve(__dirname, '../src/lib/reportsExport.ts');
const reportsPagePath = path.resolve(__dirname, '../src/pages/ReportsPage.tsx');

// Transpile the actual TypeScript module in memory so tests run directly against production code
const built = esbuild.buildSync({
  entryPoints: [reportsTsPath],
  bundle: true,
  format: 'esm',
  write: false,
  platform: 'neutral',
});
const dataUrl = `data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`;
const mod = await import(dataUrl);

const {
  buildWeeklyReportData,
  buildWeeklyReportCsv,
  buildDoseScheduleIcs,
  escapeCsvCell,
} = mod;

test('buildWeeklyReportData computes 7-day counts, adherence %, and caregiver alerts', () => {
  const report = buildWeeklyReportData({
    profileId: 'aaji',
    profileName: 'Sunita Deshmukh',
    todayDateKey: '2026-12-19',
    isDemo: true,
    logs: [
      {
        doseId: 'd1',
        profileId: 'aaji',
        medicineName: 'Amlodipine 5 mg',
        dateKey: '2026-12-18',
        status: 'taken',
        timestamp: '2026-12-18T08:05:00Z',
        displayTime: '8:05 AM',
      },
      {
        doseId: 'd2',
        profileId: 'aaji',
        medicineName: 'Dolo 650',
        dateKey: '2026-12-17',
        status: 'skipped',
        timestamp: '2026-12-17T13:30:00Z',
        displayTime: '1:30 PM',
      },
      {
        doseId: 'd3',
        profileId: 'aaji',
        medicineName: 'Warfarin 2 mg',
        dateKey: '2026-12-16',
        status: 'missed',
        timestamp: '2026-12-16T21:00:00Z',
        displayTime: '9:00 PM',
      },
      {
        doseId: 'd4',
        profileId: 'other-user',
        medicineName: 'Other Med',
        dateKey: '2026-12-18',
        status: 'taken',
        timestamp: '2026-12-18T08:05:00Z',
        displayTime: '8:05 AM',
      },
    ],
    todayStates: [
      {
        dose: {
          id: 'd1',
          profileId: 'aaji',
          timeOfDay: 'morning',
          timeLabel: '8:00 AM',
          scheduledMinutes: 480,
          medicineName: 'Amlodipine 5 mg',
          doseDetail: '1 tablet',
          foodInstruction: 'After breakfast',
          pillShape: 'round-white',
        },
        status: 'snoozed',
        log: {
          doseId: 'd1',
          profileId: 'aaji',
          medicineName: 'Amlodipine 5 mg',
          dateKey: '2026-12-19',
          status: 'snoozed',
          timestamp: '2026-12-19T08:10:00Z',
          displayTime: '8:10 AM',
        },
        overdueMinutes: 10,
      },
      {
        dose: {
          id: 'd2',
          profileId: 'aaji',
          timeOfDay: 'afternoon',
          timeLabel: '1:30 PM',
          scheduledMinutes: 810,
          medicineName: 'Dolo 650',
          doseDetail: '1 tablet',
          foodInstruction: 'After lunch',
          pillShape: 'oval-cream',
        },
        status: 'missed',
        statusNote: 'Missed (75 min past 1:30 PM)',
        overdueMinutes: 75,
      },
    ],
  });

  assert.equal(report.days.length, 7);
  assert.equal(report.totals.taken, 1);
  assert.equal(report.totals.skipped, 1);
  assert.equal(report.totals.snoozed, 1);
  assert.equal(report.totals.missed, 2);
  assert.equal(report.totals.total, 5);
  assert.equal(report.totals.adherencePercent, 20);
  // Two missed doses => two caregiver alerts (and other-user excluded)
  assert.equal(report.caregiverAlerts.length, 2);
  assert.ok(report.rows.every((r) => r.profileName === 'Sunita Deshmukh'));
  assert.ok(report.rows.every((r) => r.dataSource === 'Demo data'));
});

test('buildWeeklyReportCsv escapes commas, quotes, and formula injection and labels Demo data', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('Crocin, "650 mg"'), '"Crocin, ""650 mg"""');

  const report = buildWeeklyReportData({
    profileId: 'aaji',
    profileName: 'Sunita Deshmukh',
    todayDateKey: '2026-12-19',
    isDemo: true,
    logs: [],
    todayStates: [
      {
        dose: {
          id: 'd1',
          profileId: 'aaji',
          timeOfDay: 'morning',
          timeLabel: '8:00 AM',
          scheduledMinutes: 480,
          medicineName: 'Amlodipine, 5 mg',
          doseDetail: '1 tablet',
          foodInstruction: 'After breakfast',
          pillShape: 'round-white',
        },
        status: 'taken',
        log: {
          doseId: 'd1',
          profileId: 'aaji',
          medicineName: 'Amlodipine, 5 mg',
          dateKey: '2026-12-19',
          status: 'taken',
          timestamp: '2026-12-19T08:05:00Z',
          displayTime: '8:05 AM',
        },
        overdueMinutes: 0,
      },
    ],
  });

  const csv = buildWeeklyReportCsv(report);
  const lines = csv.trim().split('\r\n');
  assert.equal(
    lines[0],
    'date,profile,medicine,scheduled_time,status,logged_time,caregiver_alert,data_source',
  );
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes('"Amlodipine, 5 mg"'));
  assert.ok(lines[1].endsWith(',No,Demo data'));
});

test('buildDoseScheduleIcs generates valid RFC 5545 calendar with Demo data label and disclaimer', () => {
  const ics = buildDoseScheduleIcs({
    profileName: 'Sunita Deshmukh',
    startDateKey: '2026-12-19',
    isDemo: true,
    daysCount: 30,
    now: new Date('2026-12-19T10:00:00Z'),
    doses: [
      {
        id: 'aaji-am-1',
        profileId: 'aaji',
        timeOfDay: 'morning',
        timeLabel: '8:00 AM',
        scheduledMinutes: 480,
        medicineName: 'Amlodipine 5 mg',
        doseDetail: '1 white tablet',
        foodInstruction: 'After breakfast, with water',
        pillShape: 'round-white',
      },
      {
        id: 'aaji-night-1',
        profileId: 'aaji',
        timeOfDay: 'night',
        timeLabel: '9:00 PM',
        scheduledMinutes: 1260,
        medicineName: 'Warfarin 2 mg',
        doseDetail: '1 peach tablet',
        foodInstruction: 'After dinner',
        pillShape: 'scored-peach',
      },
    ],
  });

  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal((ics.match(/BEGIN:VEVENT\r\n/g) || []).length, 2);
  assert.ok(ics.includes('DTSTART:20261219T080000\r\n'));
  assert.ok(ics.includes('DTEND:20261219T081500\r\n'));
  assert.ok(ics.includes('DTSTART:20261219T210000\r\n'));
  assert.ok(ics.includes('RRULE:FREQ=DAILY;COUNT=30\r\n'));
  assert.ok(ics.includes('SUMMARY:[Demo data] Amlodipine 5 mg\r\n'));
  assert.ok(ics.includes('Information only. Not medical advice.'));
  assert.ok(ics.includes('TRIGGER:-PT5M\r\n'));

  // Signed-in export must NOT add [Demo data] prefix
  const signedInIcs = buildDoseScheduleIcs({
    profileName: 'Meera Patil',
    startDateKey: '2026-12-19',
    isDemo: false,
    doses: [
      {
        id: 'm1',
        profileId: 'u1',
        timeOfDay: 'morning',
        timeLabel: '9:00 AM',
        scheduledMinutes: 540,
        medicineName: 'Crocin',
        doseDetail: 'Saved medicine',
        foodInstruction: 'After breakfast',
        pillShape: 'round-white',
      },
    ],
  });
  assert.ok(signedInIcs.includes('SUMMARY:Crocin\r\n'));
  assert.ok(!signedInIcs.includes('[Demo data]'));
});

test('ReportsPage includes mandatory print footer and Demo data labelling', () => {
  const src = fs.readFileSync(reportsPagePath, 'utf-8');
  assert.ok(src.includes('Information only. Not medical advice'));
  assert.ok(src.includes('Demo data'));
  assert.ok(src.includes('window.print()'));
});

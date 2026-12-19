import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, '..');

async function loadTsModule(relPath) {
  const fullPath = path.join(FRONTEND_ROOT, relPath);
  const source = readFileSync(fullPath, 'utf-8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(transpiled, 'utf-8').toString('base64')}`;
  return import(dataUrl);
}

test('generateBookableSlots prevents double booking (exact and overlapping) and blocks demo doctors', async () => {
  const mod = await loadTsModule('src/lib/appointmentsExport.ts');

  // 2026-12-21 is a Monday (day_of_week = 1)
  const rules = [
    {
      day_of_week: 1,
      start_time: '10:00:00',
      end_time: '12:00:00',
      slot_length_minutes: 30,
      is_active: true,
    },
  ];

  // Book 10:30–11:00 exact and 11:15–11:45 overlapping (blocks both 11:00–11:30 and 11:30–12:00)
  const bookedSlots = [
    {
      slot_start: new Date(2026, 11, 21, 10, 30, 0).toISOString(),
      slot_end: new Date(2026, 11, 21, 11, 0, 0).toISOString(),
    },
    {
      slot_start: new Date(2026, 11, 21, 11, 15, 0).toISOString(),
      slot_end: new Date(2026, 11, 21, 11, 45, 0).toISOString(),
    },
  ];

  const morningBeforeOpen = new Date(2026, 11, 21, 8, 0, 0).getTime();

  const openSlots = mod.generateBookableSlots({
    dateKey: '2026-12-21',
    rules,
    bookedSlots,
    isDemo: false,
    nowMs: morningBeforeOpen,
  });

  // Only 10:00–10:30 should remain free
  assert.equal(openSlots.length, 1);
  assert.match(openSlots[0].label, /10:00 AM/);

  // Demo doctors MUST always yield zero bookable slots
  const demoSlots = mod.generateBookableSlots({
    dateKey: '2026-12-21',
    rules,
    bookedSlots: [],
    isDemo: true,
    nowMs: morningBeforeOpen,
  });
  assert.deepEqual(demoSlots, []);
});

test('buildAppointmentIcs includes Jitsi link, 24h and 30m VALARM reminders, and medical disclaimer', async () => {
  const mod = await loadTsModule('src/lib/appointmentsExport.ts');

  const ics = mod.buildAppointmentIcs(
    {
      id: 'appt-online-1',
      doctorName: 'Dr. Meera Joshi',
      doctorSpeciality: 'Cardiologist',
      doctorCity: 'Pune',
      visitType: 'online',
      status: 'accepted',
      slotStart: '2026-12-22T05:00:00.000Z',
      slotEnd: '2026-12-22T05:30:00.000Z',
      patientNote: 'Review warfarin and BP medicines',
      jitsiMeetingUrl: 'https://meet.jit.si/paracetamol-testroom123',
    },
    new Date('2026-12-20T00:00:00Z'),
  );

  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /BEGIN:VEVENT/);
  assert.match(ics, /SUMMARY:Online video \(Jitsi\) with Dr\. Meera Joshi/);
  assert.match(ics, /LOCATION:https:\/\/meet\.jit\.si\/paracetamol-testroom123/);
  assert.match(ics, /TRIGGER:-PT24H/);
  assert.match(ics, /TRIGGER:-PT30M/);
  assert.match(ics, /Information only\. Not medical advice\./);
  assert.match(ics, /END:VCALENDAR/);
});

test('ApprovedDoctorsCityMap uses public city hubs and distance bands only, never exact doctor coordinates', () => {
  const mapSource = readFileSync(
    path.join(FRONTEND_ROOT, 'src/components/doctors/ApprovedDoctorsCityMap.tsx'),
    'utf-8',
  );

  assert.match(mapSource, /OpenStreetMap/);
  assert.match(mapSource, /PUBLIC_CITY_CENTERS/);
  assert.match(mapSource, /formatDistanceBand/);
  // Must never read exact doctor lat/lng or clinic_address
  assert.doesNotMatch(mapSource, /doc\.latitude|doc\.longitude|doc\.clinic_address|registration_number/);
});

test('DoctorsPage never uses select("*") on doctor_profiles and blocks demo doctor bookings', () => {
  const pageSource = readFileSync(path.join(FRONTEND_ROOT, 'src/pages/DoctorsPage.tsx'), 'utf-8');

  assert.doesNotMatch(pageSource, /from\(['"]doctor_profiles['"]\)[\s\S]{0,80}select\(\s*['"]\*['"]\s*\)/);
  assert.match(pageSource, /Demo doctor — bookings disabled/);
  assert.match(pageSource, /search_bookable_doctors/);
  assert.match(pageSource, /book_appointment/);
  assert.match(pageSource, /get_doctor_booked_slots/);
});

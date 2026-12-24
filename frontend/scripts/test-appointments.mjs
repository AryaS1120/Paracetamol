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

test('generateBookableSlots uses India time (IST), enforces weekly hours & slot length, prevents double booking, and blocks demo doctors', async () => {
  const mod = await loadTsModule('src/lib/appointmentsExport.ts');

  // 2026-12-21 is a Monday (day_of_week = 1 in IST)
  const rules = [
    {
      day_of_week: 1,
      start_time: '10:00:00',
      end_time: '12:00:00',
      slot_length_minutes: 30,
      is_active: true,
    },
  ];

  // Book 10:30–11:00 IST exact (05:00Z–05:30Z) and 11:15–11:45 IST overlapping (05:45Z–06:15Z)
  const bookedSlots = [
    {
      slot_start: '2026-12-21T05:00:00.000Z',
      slot_end: '2026-12-21T05:30:00.000Z',
    },
    {
      slot_start: '2026-12-21T05:45:00.000Z',
      slot_end: '2026-12-21T06:15:00.000Z',
    },
  ];

  // 08:00 AM IST on 2026-12-21 == 02:30:00Z
  const morningBeforeOpenMs = Date.parse('2026-12-21T02:30:00.000Z');

  const openSlots = mod.generateBookableSlots({
    dateKey: '2026-12-21',
    rules,
    bookedSlots,
    isDemo: false,
    nowMs: morningBeforeOpenMs,
  });

  // Only 10:00–10:30 AM IST (04:30Z–05:00Z) should remain free
  assert.equal(openSlots.length, 1);
  assert.equal(openSlots[0].startIso, '2026-12-21T04:30:00.000Z');
  assert.equal(openSlots[0].endIso, '2026-12-21T05:00:00.000Z');
  assert.match(openSlots[0].label, /10:00 AM – 10:30 AM IST/);

  // Off-day (Tuesday 2026-12-22, no rule) returns []
  const offDaySlots = mod.generateBookableSlots({
    dateKey: '2026-12-22',
    rules,
    bookedSlots: [],
    isDemo: false,
    nowMs: morningBeforeOpenMs,
  });
  assert.deepEqual(offDaySlots, []);

  // Demo doctors MUST always yield zero bookable slots
  const demoSlots = mod.generateBookableSlots({
    dateKey: '2026-12-21',
    rules,
    bookedSlots: [],
    isDemo: true,
    nowMs: morningBeforeOpenMs,
  });
  assert.deepEqual(demoSlots, []);
});

test('booking horizon enforces 60-day limit and upcoming limit counts active future appointments', async () => {
  const mod = await loadTsModule('src/lib/appointmentsExport.ts');

  const nowMs = Date.parse('2026-12-20T04:00:00.000Z'); // 09:30 IST on Dec 20, 2026
  const dates = mod.getUpcomingAppointmentDates(90, nowMs);
  assert.equal(dates.length, 60);
  assert.equal(dates[0].dateKey, '2026-12-20');

  // A date 70 days ahead (2027-02-28, Sunday) must return [] even if Sunday is active
  const rules = [
    {
      day_of_week: 0,
      start_time: '10:00:00',
      end_time: '12:00:00',
      slot_length_minutes: 30,
      is_active: true,
    },
  ];
  const tooFarSlots = mod.generateBookableSlots({
    dateKey: '2027-02-28',
    rules,
    bookedSlots: [],
    isDemo: false,
    nowMs,
  });
  assert.deepEqual(tooFarSlots, []);

  // 5-upcoming-appointments counter ignores cancelled, declined, and past rows
  const count = mod.countUpcomingPatientAppointments(
    [
      { status: 'pending', slot_end: '2026-12-21T06:00:00.000Z' },
      { status: 'accepted', slot_end: '2026-12-22T06:00:00.000Z' },
      { status: 'reschedule_suggested', slot_end: '2026-12-23T06:00:00.000Z' },
      { status: 'pending', slot_end: '2026-12-24T06:00:00.000Z' },
      { status: 'accepted', slot_end: '2026-12-25T06:00:00.000Z' },
      { status: 'cancelled', slot_end: '2026-12-26T06:00:00.000Z' },
      { status: 'declined', slot_end: '2026-12-27T06:00:00.000Z' },
      { status: 'accepted', slot_end: '2026-12-19T06:00:00.000Z' }, // past
    ],
    nowMs,
  );
  assert.equal(count, 5);

  // Plain-language error mapping for all 010 booking limit errors
  assert.match(
    mod.formatBookingError('You already have 5 upcoming appointments. Cancel one before booking another.'),
    /5 upcoming appointments/i,
  );
  assert.match(
    mod.formatBookingError('You can book up to 60 days ahead.'),
    /60 days ahead/i,
  );
  assert.match(
    mod.formatBookingError("That time is outside the doctor's hours."),
    /outside.*weekly hours.*India time/i,
  );
  assert.match(
    mod.formatBookingError('Please choose a standard slot of 30 minutes.'),
    /schedule length/i,
  );
  assert.match(
    mod.formatBookingError('This doctor is not available on that day.'),
    /open days/i,
  );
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
  assert.doesNotMatch(mapSource, /doc\.latitude|doc\.longitude|doc\.clinic_address|registration_number/);
});

test('DoctorsPage never calls search_bookable_doctors while signed out, never uses select("*") on doctor_profiles, and filters out demo doctors', () => {
  const pageSource = readFileSync(path.join(FRONTEND_ROOT, 'src/pages/DoctorsPage.tsx'), 'utf-8');

  assert.doesNotMatch(pageSource, /from\(['"]doctor_profiles['"]\)[\s\S]{0,80}select\(\s*['"]\*['"]\s*\)/);
  assert.match(pageSource, /if\s*\(user\)\s*\{[\s\S]{0,180}rpc\(\s*'search_bookable_doctors'/);
  assert.match(pageSource, /!Boolean\(row\.is_demo\)/);
  assert.match(pageSource, /No doctors have joined yet\./);
  assert.match(pageSource, /Join as a doctor/);
  assert.match(pageSource, /book_appointment/);
  assert.match(pageSource, /get_doctor_booked_slots/);
});

test('Empty profile after delete and required doctor signup fields without defaults', () => {
  const authCtx = readFileSync(path.join(FRONTEND_ROOT, 'src/context/AuthContext.tsx'), 'utf-8');
  const safetyCtx = readFileSync(
    path.join(FRONTEND_ROOT, 'src/context/SafetyCheckContext.tsx'),
    'utf-8',
  );
  const authPage = readFileSync(path.join(FRONTEND_ROOT, 'src/pages/AuthPage.tsx'), 'utf-8');
  const docDash = readFileSync(
    path.join(FRONTEND_ROOT, 'src/pages/DoctorDashboardPage.tsx'),
    'utf-8',
  );

  // Blank full_name preserved instead of resurrecting deleted metadata
  assert.match(authCtx, /typeof data\.full_name === 'string' \? data\.full_name\.trim\(\) : ''/);
  // Doctor signup rejects blank speciality / city / registration number
  assert.match(authCtx, /if\s*\(!cleanSpec \|\| !cleanCity \|\| !cleanReg\)/);
  assert.match(authPage, /Speciality \(required\)/);
  assert.match(authPage, /City \(required\)/);
  // Empty profile (age=0) never sent as age 0 to safety engine
  assert.match(safetyCtx, /age:\s*activeProfile\.age > 0 \? activeProfile\.age : null/);
  // Doctor dashboard gracefully handles missing/deleted doctor profile
  assert.match(docDash, /Your doctor profile is empty or was deleted/);
});


test('multiple availability windows per day generate slots in every window and reject overlaps', async () => {
  const mod = await loadTsModule('src/lib/appointmentsExport.ts');

  // Morning 10:00-13:00 and Evening 16:00-19:00 on Monday (dow = 1), 60-min slots
  const twoWindows = [
    {
      day_of_week: 1,
      start_time: '10:00:00',
      end_time: '13:00:00',
      slot_length_minutes: 60,
      is_active: true,
    },
    {
      day_of_week: 1,
      start_time: '16:00:00',
      end_time: '19:00:00',
      slot_length_minutes: 60,
      is_active: true,
    },
  ];

  // Valid non-overlapping windows return null
  assert.equal(mod.findOverlappingAvailabilityWindows(twoWindows), null);

  // Adjacent windows (10:00-13:00 and 13:00-16:00) do NOT overlap
  assert.equal(
    mod.findOverlappingAvailabilityWindows([
      twoWindows[0],
      { ...twoWindows[1], start_time: '13:00:00', end_time: '16:00:00' },
    ]),
    null,
  );

  // Overlapping windows (10:00-13:00 and 12:30-15:00) MUST return an error message
  const overlapErr = mod.findOverlappingAvailabilityWindows([
    twoWindows[0],
    { ...twoWindows[1], start_time: '12:30:00', end_time: '15:00:00' },
  ]);
  assert.ok(overlapErr && /overlaps/i.test(overlapErr));

  // Book 17:00-18:00 IST (11:30Z-12:30Z) in evening window
  const morningBeforeOpenMs = Date.parse('2026-12-21T02:30:00.000Z');
  const slots = mod.generateBookableSlots({
    dateKey: '2026-12-21',
    rules: twoWindows,
    bookedSlots: [
      {
        slot_start: '2026-12-21T11:30:00.000Z',
        slot_end: '2026-12-21T12:30:00.000Z',
      },
    ],
    isDemo: false,
    nowMs: morningBeforeOpenMs,
  });

  // 3 morning slots (10-11, 11-12, 12-13) + 2 remaining evening slots (16-17, 18-19) = 5 slots
  assert.equal(slots.length, 5);
  assert.match(slots[0].label, /10:00 AM – 11:00 AM IST/);
  assert.match(slots[3].label, /4:00 PM – 5:00 PM IST/);
  assert.match(slots[4].label, /6:00 PM – 7:00 PM IST/);
  // Gap 13:00-16:00 must have NO slots starting during 1 PM, 2 PM, or 3 PM
  assert.ok(slots.every((s) => !/^(1:00 PM|2:00 PM|3:00 PM)/.test(s.label)));
});

test('doctor cancel with note and multi-window save RPCs are wired in UI and reason is shown to patient', () => {
  const docSection = readFileSync(
    path.join(FRONTEND_ROOT, 'src/components/doctors/DoctorAppointmentsSection.tsx'),
    'utf-8',
  );
  const patientPage = readFileSync(
    path.join(FRONTEND_ROOT, 'src/pages/DoctorsPage.tsx'),
    'utf-8',
  );

  const apptsPage = readFileSync(
    path.join(FRONTEND_ROOT, 'src/pages/AppointmentsPage.tsx'),
    'utf-8',
  );

  assert.match(docSection, /doctor_cancel_appointment/);
  assert.match(docSection, /save_my_doctor_availability/);
  assert.match(docSection, /Add time window/);
  assert.match(docSection, /Cancel with note/);
  assert.match(apptsPage, /Doctor cancellation note:/);
  assert.ok(!/Filter approved doctors/.test(apptsPage));
});

test('time-off dates and accepting_new_bookings=false block booking, join link only opens within 15 minutes, and privacy rules hold', async () => {
  const mod = await import('../src/lib/appointmentsExport.ts');
  const rule = [
    {
      day_of_week: 1, // Monday
      start_time: '10:00:00',
      end_time: '12:00:00',
      slot_length_minutes: 30,
      is_active: true,
    },
  ];
  const morningUtcMs = Date.parse('2026-12-21T02:30:00.000Z'); // Monday 8:00 AM IST

  // Time-off blocks all slots on 2026-12-21
  const blockedByLeave = mod.generateBookableSlots({
    dateKey: '2026-12-21',
    rules: rule,
    bookedSlots: [],
    timeOffRanges: [{ start_date: '2026-12-20', end_date: '2026-12-28' }],
    isDemo: false,
    nowMs: morningUtcMs,
  });
  assert.equal(blockedByLeave.length, 0);

  const leaveBadge = mod.getDoctorAvailabilityBadge({
    isDemo: false,
    acceptingNewBookings: true,
    timeOffRanges: [{ start_date: '2026-12-20', end_date: '2026-12-28' }],
    rules: rule,
    nowMs: morningUtcMs,
  });
  assert.equal(leaveBadge, 'On leave until 28 Dec');

  // acceptingNewBookings=false blocks all slots and shows badge
  const paused = mod.generateBookableSlots({
    dateKey: '2026-12-21',
    rules: rule,
    bookedSlots: [],
    acceptingNewBookings: false,
    isDemo: false,
    nowMs: morningUtcMs,
  });
  assert.equal(paused.length, 0);
  assert.equal(
    mod.getDoctorAvailabilityBadge({
      isDemo: false,
      acceptingNewBookings: false,
      nowMs: morningUtcMs,
    }),
    'Not accepting bookings',
  );

  // Join video link strictly within 15 min before start through end
  const startIso = '2026-12-21T05:00:00.000Z';
  const endIso = '2026-12-21T05:30:00.000Z';
  assert.equal(mod.isWithinJoinWindow(startIso, endIso, Date.parse('2026-12-21T04:44:59.000Z')), false);
  assert.equal(mod.isWithinJoinWindow(startIso, endIso, Date.parse('2026-12-21T04:45:00.000Z')), true);
  assert.equal(mod.isWithinJoinWindow(startIso, endIso, Date.parse('2026-12-21T05:30:00.000Z')), true);
  assert.equal(mod.isWithinJoinWindow(startIso, endIso, Date.parse('2026-12-21T05:30:01.000Z')), false);

  // Privacy checks on migration 015 and frontend callers
  const migration015 = readFileSync(
    path.resolve(FRONTEND_ROOT, '../supabase/migrations/015_doctor_time_off_and_profile.sql'),
    'utf-8',
  );
  assert.match(migration015, /alter table public\.doctor_time_off enable row level security/i);
  assert.match(migration015, /returns table \(\s*start_date date,\s*end_date date\s*\)/i);
  assert.match(migration015, /revoke execute on function public\.get_doctor_time_off_dates/i);
  assert.match(migration015, /char_length\(bio\) <= 300/i);

  const doctorsPage = readFileSync(path.join(FRONTEND_ROOT, 'src/pages/DoctorsPage.tsx'), 'utf-8');
  assert.ok(!doctorsPage.includes("from('doctor_time_off')"), 'Patients must never query doctor_time_off directly');
  assert.ok(doctorsPage.includes("rpc('get_doctor_time_off_dates'"));

  const appTsx = readFileSync(path.join(FRONTEND_ROOT, 'src/App.tsx'), 'utf-8');
  assert.match(appTsx, /path="doctors" element=\{<DoctorsPage \/>\}/);
  assert.match(appTsx, /path="appointments" element=\{<AppointmentsPage \/>\}/);
});

test('Directory, chatbot, landing, and honest limits exclude demo doctors and show real empty state with Join as a doctor', () => {
  const doctorsPage = readFileSync(
    path.join(FRONTEND_ROOT, 'src/pages/DoctorsPage.tsx'),
    'utf-8',
  );
  const chatbotSection = readFileSync(
    path.join(FRONTEND_ROOT, 'src/components/landing/HealthChatbotSection.tsx'),
    'utf-8',
  );
  const landingPage = readFileSync(
    path.join(FRONTEND_ROOT, 'src/pages/LandingPage.tsx'),
    'utf-8',
  );
  const testingPage = readFileSync(
    path.join(FRONTEND_ROOT, 'src/pages/TestingPage.tsx'),
    'utf-8',
  );
  const heroSrc = readFileSync(
    path.join(FRONTEND_ROOT, 'src/components/landing/HeroIllustration.tsx'),
    'utf-8',
  );

  assert.doesNotMatch(doctorsPage, /\{doc\.is_demo && \([\s\S]{0,220}Demo data/);
  assert.match(doctorsPage, /No doctors have joined yet\./);
  assert.match(doctorsPage, /Join as a doctor/);

  assert.doesNotMatch(chatbotSection, /\{doc\.is_demo && \([\s\S]{0,220}Demo data/);
  assert.match(chatbotSection, /filter\(\(d\) => !d\.is_demo\)/);
  assert.match(chatbotSection, /No doctors have joined yet\./);
  assert.match(chatbotSection, /Join as a doctor/);

  assert.doesNotMatch(landingPage, /DEMO_DOCTORS_PREVIEW/);
  assert.match(landingPage, /For doctors/);
  assert.match(landingPage, /Join as a doctor/);
  assert.doesNotMatch(landingPage, /verified doctors/i);

  assert.doesNotMatch(testingPage, /6 fictional sample doctors/i);
  assert.match(heroSrc, /Today · Example/);

  // supabase.ts normalizes trailing /rest/v1/ paths cleanly
  const supabaseSrc = readFileSync(path.join(FRONTEND_ROOT, 'src/lib/supabase.ts'), 'utf-8');
  assert.match(supabaseSrc, /export function normalizeSupabaseUrl/);
  assert.match(supabaseSrc, /parsed\.origin/);
  // DoctorsPage surfaces missing Supabase config and logs only RPC status on failure
  assert.match(doctorsPage, /frontend\/\.env\.local/);
  assert.match(doctorsPage, /doctor_search_rpc_failed/);
});

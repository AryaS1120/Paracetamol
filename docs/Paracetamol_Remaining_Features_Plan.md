# Paracetamol: remaining features plan

How to use: do one phase per new Antigravity chat, test it, then move on. Phases 1 to 4 first (before the online round, tentatively 26 Dec to 10 Jan). Phases 5 to 9 before the finale (tentatively 20-21 Feb). Confirm all dates on the official portal.

## 0. Add this block to AGENTS.md first (it shortens every prompt)

```
Rules for every task:
- Database: write numbered SQL migration files only and never run SQL. Enable RLS on every new table, write policies, grant only the privileges the policies need to authenticated (nothing to anon unless stated), never grant all. Function parameters use a p_ prefix and never match returned column names. Security-definer functions set search_path and revoke execute from public and anon unless public use is intended.
- No select('*') on tables with private columns.
- Publishable key only in code. Secrets only in backend/.env.
- Made-up data only. Label demo content "Demo data".
- Medical rows go in tables or CSV with verified=false and an empty source until the user verifies them. Never invent medical facts.
- Rules decide safety. AI only explains and words things.
- Finish every task with tests, real results, the list of files changed, an update to docs/PROGRESS.md, then stop.
```

## 1. Free alternatives for paid or limited services

Prices and free limits change, so check each one before relying on it.

| Wanted feature | Paid or limited problem | Free alternative we will use |
|---|---|---|
| SMS and WhatsApp reminders | Need paid or approved business accounts | `wa.me` and `sms:` links that open the user's own app with a ready message (the user taps send). Label real automatic sending as "planned" |
| Voice-call reminders | Paid telephony | In-app read-aloud (browser speech). No real calls |
| Push reminders | Reliable background push needs an always-on server | Browser notifications while the app is open or installed, plus `.ics` calendar export. Say honestly what happens when the app is closed |
| Email (weekly report) | Limited free tiers | Download the report (CSV and print-to-PDF). Add email later only if a free tier fits |
| PDF generation | Server tools cost time | Browser print-to-PDF or jsPDF, all on the user's device |
| Reading PDFs and lab reports | AI quota and data use | Gemini free tier with made-up files only (free-tier content may be used by Google), Tesseract.js as a fallback |
| Translation beyond 3 languages | Medical text needs review | Keep English, Hindi and Marathi as the reviewed set. Other languages stay "draft". Bhashini (Government of India) is an option after registration |
| Record storage | Storage limits | Supabase Storage free tier, private bucket, 5 MB limit per file, made-up files only |
| Maps and addresses | Geocoding limits | Leaflet and OpenStreetMap tiles (follow the tile policy, light use). A fixed list of city coordinates instead of live address search |
| Video consults | Paid video platforms | A Jitsi meeting link (check current terms). Do not build calling |
| Doctor credential AI check | Could look like real verification | Skip it. A human admin reviews, and the app says so |
| Pharmacy ordering | Partnerships | Plain outbound links. No partnership claims |
| Hosting | Free hosts sleep or pause | Vercel, Render and Supabase free tiers. Open the site before any demo. Check limits |

## 2. Phases and prompts

Start each prompt with: `Read AGENTS.md and docs/PROGRESS.md.`

### Phase 1: Privacy and data control
```
Phase 1: privacy and data control.
(1) First sign-in consent screen in plain language: what is stored, who can see it, and that scans and chat messages go to an AI service. Store consent with a timestamp. No pre-ticked boxes.
(2) "Export my data": downloads a JSON file of only the signed-in user's rows.
(3) "Delete my data": a security-definer function that removes the user's rows from every table. Type DELETE to confirm. Tell me whether removing the login account itself is possible without a secret key; if not, say so on screen.
(4) A patient-visible access log showing which doctor viewed shared data and when, with a note that the app writes these logs.
(5) Tests: one user cannot export or delete another's data.
```

### Phase 2: Reports and exports
```
Phase 2: reports. All on the user's device, no new services.
(1) Printable one-page doctor summary (medicines, allergies, conditions, 7-day adherence, current red or yellow warnings, generation date, footer "Information only. Not medical advice"). Use browser print-to-PDF styling.
(2) Weekly report with taken, skipped, snoozed, missed, caregiver alerts, a 7-day chart and a CSV download.
(3) .ics export for the dose schedule.
```

### Phase 3: Reminders, install and offline
```
Phase 3: reminders and offline.
(1) Browser notifications for doses with a plain explanation before asking permission and a test button.
(2) Installable PWA with vite-plugin-pwa.
(3) Offline snapshot of today's schedule and the emergency health card, stored on the device, showing "last updated", and cleared on sign-out.
(4) wa.me and sms: buttons that open the user's own app with a prewritten message to the caregiver. No sending services.
(5) In docs/PROGRESS.md, state honestly what does and does not work when the app is closed, and on iPhone.
```

### Phase 4: Safety data expansion
```
Phase 4: safety data. SQL or CSV only, all rows verified=false with empty sources.
(1) Contraindication rules (kidney, liver, pregnancy, breastfeeding, age group), food and alcohol cautions, and generic-alternative notes ("confirm with your pharmacist"). Seed 10 example rows each.
(2) The engine uses them and shows a "Not yet verified" badge on unverified rows. Unknown stays grey.
(3) An "About this medicine" card written by AI in plain language (purpose, common side effects, food timing), labelled "AI-written general information". It can never change a safety status.
(4) Tests for each rule and for grey on unknown.
```
Your job here: verify every row against a trusted label or source, then mark it verified.

### Phase 5: Appointments and map
```
Phase 5: appointments.
(1) Doctors set weekly availability and slot length. (2) Patients book a slot with an approved doctor; no double booking (database constraint); doctor accepts, declines or suggests another time. (3) Visit types: clinic, online (Jitsi link) and follow-up. (4) Patient map of approved doctors by city using the Leaflet setup and distance bands only, no exact locations. (5) Filters: speciality, city, language, gender, online available, same-day available. (6) Reminders and .ics for appointments. (7) Demo doctors cannot receive bookings. Tests for double booking and for one patient reading another's appointments.
```

### Phase 6: Scanner upgrade
```
Phase 6: scanner. Made-up files only.
(1) Accept JPG, PNG, WebP and PDF (type and size checks, 5 MB) and pasted text. (2) Also extract duration, quantity, doctor details and follow-up instructions, never inventing missing fields. (3) Show blanks as prompts; tablet-total calculator when frequency and duration are known; editable reminder times. (4) Schedule preview before saving and a "I checked each line against my paper prescription" tick. (5) Unsigned or unclear prescriptions are "Needs review", never a fraud verdict. (6) A follow-up appointment suggestion when stated.
```

### Phase 7: Records, share links and lab explainer
```
Phase 7: records.
(1) Private storage bucket with policies so each user reaches only their own folder; 5 MB limit; folders and tags per family member.
(2) Share links: random token (store only its hash), expiry of at most 7 days, revoke, limited to selected items, QR via qrcode.react, rate limited, and every open logged.
(3) Lab report explainer: the backend extracts values, the user confirms them, and each marker is labelled normal, outside range or unclear ONLY against the printed reference range. No diagnosis. End with 2 to 4 questions to ask the doctor.
(4) Tests: a link stops working after expiry and after revoke; one user cannot open another's files.
```

### Phase 8: Trackers and extras
```
Phase 8: extras.
(1) Vitals tracker (BP, sugar, weight, temperature, notes) per family member with trend charts and no interpretation. (2) Inventory and refill thresholds with plain outbound pharmacy links. (3) Insurance tracker with user-entered policies and claims, masked policy numbers, and a link to official eligibility information. (4) Simple child routine view with big pictures and gentle stickers. (5) High-contrast mode. (6) Health education hub: 6 short original pages with sources cited (WHO or Indian government), in English, Hindi and Marathi, flagged for review. (7) Add Kiran 1800-599-0019 and 104 to the helplines only after verifying each on an official source and telling me which are unconfirmed. (8) Family sharing flags for vitals and alerts.
```

### Phase 9: Doctor and admin extras
```
Phase 9: doctor and admin.
(1) Doctor uploads a registration certificate to a private bucket readable only by that doctor and admins. (2) Clinic timings, consultation fee, telemedicine on or off, and urgent-consult modes shown in the directory. (3) Admin queue of doctors with certificate, approve or reject with a note. (4) A simple feedback form for users, readable by admins. No AI credential scoring.
```

## 3. Things to skip or label "planned"
- Real WhatsApp, SMS and voice-call sending
- AI scoring of doctor credentials
- Auto-translation of every screen and medical text
- Any claim of "verified doctors", "secure" or "compliant"

## 4. Saving credits
- New chat per phase. Keep AGENTS.md short.
- Test each phase yourself before the next. Send me failures with the exact error.
- If credits run short, finish phases 1 to 4 and 5, label the rest "planned", and spend the saved time on testing, your verified data sheet and the demo.

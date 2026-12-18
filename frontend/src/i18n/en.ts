import type { SupportedLanguage } from '../context/AppSettingsContext';

export interface AppTranslation {
  langCode: SupportedLanguage;
  speechLocale: string;
  speechLangPrefix: string;
  languageDisplayName: string;
  safetyTranslationReviewed: boolean;
  draftTranslationNotice: string;
  today: {
    title: string;
    dosesProgress: (taken: number, total: number, clock: string) => string;
    fastForward: string;
    readAloud: string;
    stopReading: string;
    noSpeechSupport: string;
    noVoiceForLanguage: string;
    readingNow: string;
    whatToTakeNow: string;
    allDoneHeading: string;
    allDoneBody: (name: string) => string;
    iTookIt: string;
    snooze15: string;
    skipThisDose: string;
    skipShort: string;
    undo: string;
    dayPathHeading: string;
    dayPathSubtitle: string;
    openSafetyWarnings: string;
    checkingSafety: string;
    checkingSafetyBody: string;
    checkedMedicinesTitle: string;
    viewHealthProfile: string;
    allergyPrefix: string;
    noAllergies: string;
    ageLabel: (age: number) => string;
    periods: {
      morning: { label: string; window: string };
      afternoon: { label: string; window: string };
      evening: { label: string; window: string };
      night: { label: string; window: string };
    };
    status: {
      takenAt: (time: string) => string;
      taken: string;
      missed: (mins: number, time: string) => string;
      snoozedAt: (time: string) => string;
      snoozed: string;
      skippedAt: (time: string) => string;
      skipped: string;
      dueToday: string;
    };
    toast: {
      taken: (med: string) => string;
      snoozed: (med: string) => string;
      skipped: (med: string) => string;
      undone: string;
    };
    speechSummaryNext: (name: string, med: string, time: string, food: string) => string;
    speechSummaryAllDone: (name: string) => string;
    foodNotes: Record<string, string>;
  };
  safety: {
    title: string;
    subtitle: (name: string) => string;
    checkAgain: string;
    checking: string;
    addOrEditMedicines: string;
    runningRules: string;
    serverUnreachable: string;
    checkedCount: (meds: number, allergies: number, name: string) => string;
    detailsHeading: (count: number) => string;
    notYetVerified: string;
    whatLabel: string;
    whyLabel: string;
    whatToDoLabel: string;
    sourceLabel: string;
    sourcePending: string;
    includedMedicinesHeading: string;
    ingredientPrefix: string;
    notInListGrey: string;
    badgeRed: string;
    badgeYellow: string;
    badgeGreen: string;
    badgeGrey: string;
    statusMessageRed: string;
    statusMessageYellow: string;
    statusMessageGrey: string;
    statusMessageUnreachable: string;
    greenMessage: (pairCount: number) => string;
    reasons: {
      interactionTitle: string;
      interactionWhat: (meds: string[]) => string;
      interactionWhy: (meds: string[]) => string;
      interactionWhatToDo: string;
      duplicateTitle: string;
      duplicateWhat: (meds: string[], ingredient: string) => string;
      duplicateWhy: (ingredient: string) => string;
      duplicateWhatToDo: string;
      allergyTitle: string;
      allergyWhat: (meds: string[]) => string;
      allergyWhy: string;
      allergyWhatToDo: string;
      unknownTitle: string;
      unknownWhat: (meds: string[]) => string;
      unknownWhy: string;
      unknownWhatToDo: string;
      unconfirmedTitle: string;
      unconfirmedWhat: (meds: string[]) => string;
      unconfirmedWhy: string;
      unconfirmedWhatToDo: string;
      emptyTitle: string;
      emptyWhat: string;
      emptyWhy: string;
      emptyWhatToDo: string;
      unreachableTitle: string;
      unreachableWhat: string;
      unreachableWhy: string;
      unreachableWhatToDo: string;
    };
  };
  emergency: {
    sheetTitle: string;
    sheetDescription: string;
    notAmbulanceNotice: string;
    numbersHeading: string;
    service112Title: string;
    service112Subtitle: string;
    service108Title: string;
    service108Subtitle: string;
    confirmTapLabel: string;
    confirmCallHeading: (num: string) => string;
    confirmCallBody: (title: string) => string;
    callNowButton: (num: string) => string;
    cancelButton: string;
    openCardButton: string;
    cardPageTitle: string;
    cardPageSubtitle: string;
    printButton: string;
    openProfileButton: string;
    printDemoNotice: string;
    cardHeaderTag: string;
    bloodGroupLabel: string;
    allergiesHeading: string;
    noAllergies: string;
    conditionsHeading: string;
    medicinesHeading: string;
    kidneyLiverHeading: string;
    kidneyLabel: string;
    liverLabel: string;
    contactHeading: string;
    footerNote: string;
  };
}

export const EN_STRINGS: AppTranslation = {
  langCode: 'en',
  speechLocale: 'en-IN',
  speechLangPrefix: 'en',
  languageDisplayName: 'English',
  safetyTranslationReviewed: true,
  draftTranslationNotice: '',
  today: {
    title: "Today's medicines",
    dosesProgress: (taken, total, clock) =>
      `${taken} of ${total} doses taken today · App clock ${clock}`,
    fastForward: 'Fast-forward time (+1 hr)',
    readAloud: 'Read today aloud',
    stopReading: 'Stop reading',
    noSpeechSupport: 'Read-aloud is not supported in this browser.',
    noVoiceForLanguage:
      'This device has no English voice installed for read-aloud. You can add one in your device speech settings.',
    readingNow: 'Reading your next dose aloud.',
    whatToTakeNow: 'What to take now',
    allDoneHeading: 'All scheduled doses are done for today',
    allDoneBody: (name) =>
      `No further doses are due today for ${name}. Logs are saved in this browser.`,
    iTookIt: 'I took it',
    snooze15: 'Snooze 15 min',
    skipThisDose: 'Skip this dose',
    skipShort: 'Skip',
    undo: 'Undo',
    dayPathHeading: 'Day path from morning to night',
    dayPathSubtitle:
      'Tap "I took it" as you go through the day. Actions are saved locally with a timestamp.',
    openSafetyWarnings: 'Open Safety warnings',
    checkingSafety: 'Checking medicine safety...',
    checkingSafetyBody: 'Running fixed safety rules for your current medicines.',
    checkedMedicinesTitle: 'Checked medicines',
    viewHealthProfile: 'View my health profile',
    allergyPrefix: 'Allergy',
    noAllergies: 'No known allergies recorded',
    ageLabel: (age) => `Age ${age}`,
    periods: {
      morning: { label: 'Morning', window: '7:00 AM to 11:00 AM' },
      afternoon: { label: 'Afternoon', window: '12:00 PM to 4:00 PM' },
      evening: { label: 'Evening', window: '5:00 PM to 8:00 PM' },
      night: { label: 'Night', window: '8:30 PM to 10:30 PM' },
    },
    status: {
      takenAt: (time) => `Taken at ${time}`,
      taken: 'Taken',
      missed: (mins, time) => `Missed (${mins} min past ${time})`,
      snoozedAt: (time) => `Snoozed at ${time}`,
      snoozed: 'Snoozed',
      skippedAt: (time) => `Skipped at ${time}`,
      skipped: 'Skipped',
      dueToday: 'Due today',
    },
    toast: {
      taken: (med) => `Marked ${med} as taken.`,
      snoozed: (med) => `Snoozed ${med} for 15 minutes.`,
      skipped: (med) => `Skipped ${med} for now.`,
      undone: 'Undid last medicine action.',
    },
    speechSummaryNext: (name, med, time, food) =>
      `Next medicine for ${name}: ${med} at ${time}. ${food}.`,
    speechSummaryAllDone: (name) =>
      `All scheduled medicines are done for today for ${name}.`,
    foodNotes: {},
  },
  safety: {
    title: 'Safety warnings',
    subtitle: (name) =>
      `Fixed safety rules check ${name}'s medicines and recorded allergies. AI never decides whether a medicine is safe.`,
    checkAgain: 'Check again',
    checking: 'Checking...',
    addOrEditMedicines: 'Add or edit medicines',
    runningRules: 'Running fixed safety rules...',
    serverUnreachable: 'Safety server unreachable',
    checkedCount: (meds, allergies, name) =>
      `Checked ${meds} ${meds === 1 ? 'medicine' : 'medicines'} and ${allergies} ${
        allergies === 1 ? 'allergy' : 'allergies'
      } for ${name}.`,
    detailsHeading: (count) => `Details (${count})`,
    notYetVerified: 'Not yet verified',
    whatLabel: 'What',
    whyLabel: 'Why',
    whatToDoLabel: 'What to do',
    sourceLabel: 'Source',
    sourcePending: 'Source link pending clinical verification',
    includedMedicinesHeading: 'Medicines included in this check',
    ingredientPrefix: 'Ingredient',
    notInListGrey: 'Not in our checked list (grey)',
    badgeRed: 'Red — Stop and check',
    badgeYellow: 'Yellow — Check first',
    badgeGreen: 'Green — Checked',
    badgeGrey: 'Grey — Could not check',
    statusMessageRed:
      'Do not take these together until you speak with your doctor or pharmacist.',
    statusMessageYellow: 'Check with your doctor or pharmacist before taking these.',
    statusMessageGrey:
      'We could not check every medicine. Confirm with your doctor or pharmacist.',
    statusMessageUnreachable: 'We could not check this',
    greenMessage: (pairCount) =>
      `No known problem found in our checked list of ${pairCount} pairs. This is not a complete check.`,
    reasons: {
      interactionTitle: 'Medicines that clash',
      interactionWhat: (meds) => `${meds.join(' and ')} clash.`,
      interactionWhy: (meds) =>
        `${meds.join(' and ')} have a recorded interaction that can raise health risks.`,
      interactionWhatToDo:
        'Do not take these together until you speak with your doctor or pharmacist.',
      duplicateTitle: 'Same ingredient twice',
      duplicateWhat: (meds, ingredient) =>
        `${meds.join(' and ')} both contain ${ingredient}.`,
      duplicateWhy: (ingredient) =>
        `Taking more than one medicine with ${ingredient} can accidentally double your dose.`,
      duplicateWhatToDo: 'Check with your pharmacist or doctor before taking both.',
      allergyTitle: 'Allergy alert',
      allergyWhat: (meds) =>
        `${meds.join(', ')} matches a recorded allergy in your health profile.`,
      allergyWhy: 'Taking a medicine you are allergic to can cause a serious reaction.',
      allergyWhatToDo:
        'Do not take this medicine until you speak with your doctor or pharmacist.',
      unknownTitle: 'We could not check this medicine',
      unknownWhat: (meds) =>
        `"${meds.join(', ')}" is not in our checked medicine list.`,
      unknownWhy: 'Missing or unknown medicines cannot be assumed safe.',
      unknownWhatToDo: 'Ask your doctor or pharmacist to check this medicine for you.',
      unconfirmedTitle: 'Medicine name needs confirmation',
      unconfirmedWhat: (meds) =>
        `"${meds.join(', ')}" is unclear or not yet confirmed.`,
      unconfirmedWhy: 'Unclear names can lead to checking the wrong medicine.',
      unconfirmedWhatToDo:
        'Confirm the exact medicine name from the pack or prescription first.',
      emptyTitle: 'No medicines provided',
      emptyWhat: 'There are no medicine names to check.',
      emptyWhy:
        'A safety check cannot return green without at least one confirmed, known medicine.',
      emptyWhatToDo: 'Add at least one medicine name and run the check again.',
      unreachableTitle: 'We could not check this',
      unreachableWhat: 'The safety check service could not be reached right now.',
      unreachableWhy:
        'Without running the fixed safety rules, Paracetamol cannot tell whether these medicines clash.',
      unreachableWhatToDo:
        'Check that the safety server is running, try again, or ask your pharmacist or doctor.',
    },
  },
  emergency: {
    sheetTitle: 'Emergency help',
    sheetDescription:
      'Works without sign-in. Tap a number, then confirm to place the call.',
    notAmbulanceNotice:
      'Paracetamol is not an ambulance service. In a medical emergency, call 112 or 108 first.',
    numbersHeading: 'Emergency numbers',
    service112Title: 'Call 112 — National Emergency',
    service112Subtitle: 'All-India medical, police, and fire helpline',
    service108Title: 'Call 108 — Ambulance',
    service108Subtitle: 'Emergency medical ambulance response',
    confirmTapLabel: 'Confirm',
    confirmCallHeading: (num) => `Confirm call to ${num}?`,
    confirmCallBody: (title) => `${title}. This opens your phone dialler.`,
    callNowButton: (num) => `Call ${num} now`,
    cancelButton: 'Cancel',
    openCardButton: 'Open Emergency health card',
    cardPageTitle: 'Emergency health card',
    cardPageSubtitle:
      'Show this page to a doctor, paramedic, or pharmacist in an emergency. Works without sign-in.',
    printButton: 'Print this card',
    openProfileButton: 'Open health profile',
    printDemoNotice:
      'Demo data — sample record for preview only, not a real medical document.',
    cardHeaderTag: 'Paracetamol Emergency Health Card · Demo data',
    bloodGroupLabel: 'Blood group',
    allergiesHeading: 'Allergies',
    noAllergies: 'No known allergies recorded',
    conditionsHeading: 'Health conditions',
    medicinesHeading: 'Current medicines',
    kidneyLiverHeading: 'Kidney and liver notes',
    kidneyLabel: 'Kidney',
    liverLabel: 'Liver',
    contactHeading: 'Emergency contact',
    footerNote:
      'In a real account, you decide which fields appear on your Emergency health card.',
  },
};

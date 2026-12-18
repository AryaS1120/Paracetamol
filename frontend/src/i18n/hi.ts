import type { AppTranslation } from './en';

export const HI_STRINGS: AppTranslation = {
  langCode: 'hi',
  speechLocale: 'hi-IN',
  speechLangPrefix: 'hi',
  languageDisplayName: 'हिन्दी (Hindi)',
  safetyTranslationReviewed: false,
  draftTranslationNotice: 'Draft translation, not yet reviewed (मसौदा अनुवाद, अभी समीक्षित नहीं)',
  today: {
    title: 'आज की दवाइयाँ',
    dosesProgress: (taken, total, clock) =>
      `आज ${total} में से ${taken} खुराक ली गई · ऐप समय ${clock}`,
    fastForward: 'समय 1 घंटा आगे बढ़ाएँ',
    readAloud: 'आज की दवाइयाँ सुनें',
    stopReading: 'पढ़ना बंद करें',
    noSpeechSupport: 'इस ब्राउज़र में बोलकर सुनने की सुविधा उपलब्ध नहीं है।',
    noVoiceForLanguage:
      'इस डिवाइस में हिन्दी (Hindi) की आवाज़ उपलब्ध नहीं है। आप अपने डिवाइस की स्पीच सेटिंग में हिन्दी आवाज़ जोड़ सकते हैं।',
    readingNow: 'आपकी अगली दवाई पढ़कर सुनाई जा रही है।',
    whatToTakeNow: 'अभी क्या लेना है',
    allDoneHeading: 'आज की सभी तय दवाइयाँ हो गई हैं',
    allDoneBody: (name) =>
      `${name} के लिए आज कोई और दवाई बाकी नहीं है। रिकॉर्ड इस ब्राउज़र में सहेजा गया है।`,
    iTookIt: 'मैंने ले ली',
    snooze15: '15 मिनट बाद याद दिलाएँ',
    skipThisDose: 'यह खुराक छोड़ें',
    skipShort: 'छोड़ें',
    undo: 'वापस लें',
    dayPathHeading: 'सुबह से रात तक की दवाइयाँ',
    dayPathSubtitle:
      'दवाई लेने पर "मैंने ले ली" दबाएँ। हर रिकॉर्ड समय के साथ इस डिवाइस में सहेजा जाता है।',
    openSafetyWarnings: 'सुरक्षा चेतावनियाँ देखें',
    checkingSafety: 'दवाइयों की सुरक्षा जाँच हो रही है...',
    checkingSafetyBody: 'आपकी दवाइयों पर तय मेडिकल नियम चलाए जा रहे हैं।',
    checkedMedicinesTitle: 'दवाइयों की जाँच',
    viewHealthProfile: 'मेरी स्वास्थ्य प्रोफ़ाइल देखें',
    allergyPrefix: 'एलर्जी',
    noAllergies: 'कोई एलर्जी दर्ज नहीं है',
    ageLabel: (age) => `उम्र ${age} वर्ष`,
    periods: {
      morning: { label: 'सुबह', window: 'सुबह 7:00 से 11:00 बजे' },
      afternoon: { label: 'दोपहर', window: 'दोपहर 12:00 से 4:00 बजे' },
      evening: { label: 'शाम', window: 'शाम 5:00 से 8:00 बजे' },
      night: { label: 'रात', window: 'रात 8:30 से 10:30 बजे' },
    },
    status: {
      takenAt: (time) => `${time} पर ली गई`,
      taken: 'ली गई',
      missed: (mins, time) => `छूट गई (${time} से ${mins} मिनट देर)`,
      snoozedAt: (time) => `${time} पर आगे बढ़ाई गई`,
      snoozed: 'आगे बढ़ाई गई',
      skippedAt: (time) => `${time} पर छोड़ी गई`,
      skipped: 'छोड़ी गई',
      dueToday: 'आज लेनी है',
    },
    toast: {
      taken: (med) => `${med} ली गई के रूप में दर्ज हुई।`,
      snoozed: (med) => `${med} के लिए 15 मिनट बाद याद दिलाया जाएगा।`,
      skipped: (med) => `${med} अभी के लिए छोड़ी गई।`,
      undone: 'पिछला बदलाव वापस ले लिया गया।',
    },
    speechSummaryNext: (name, med, time, food) =>
      `${name} के लिए अगली दवाई: ${med}, समय ${time}। ${food}।`,
    speechSummaryAllDone: (name) =>
      `${name} के लिए आज की सभी तय दवाइयाँ पूरी हो गई हैं।`,
    foodNotes: {
      'After breakfast with plain water': 'नाश्ते के बाद सादे पानी के साथ',
      'After lunch, only if knee aches': 'दोपहर के खाने के बाद, केवल घुटने में दर्द होने पर',
      'After evening tea or snack': 'शाम की चाय या नाश्ते के बाद',
      'After dinner, same time each night': 'रात के खाने के बाद, हर रात एक ही समय पर',
      'After breakfast': 'नाश्ते के बाद',
      'After dinner if sneezing starts': 'रात के खाने के बाद, छींक शुरू होने पर',
      'Before school, rinse mouth after': 'स्कूल से पहले, बाद में कुल्ला करें',
      'After dinner before bedtime': 'रात के खाने के बाद, सोने से पहले',
    },
  },
  safety: {
    title: 'सुरक्षा चेतावनियाँ',
    subtitle: (name) =>
      `${name} की दवाइयों और एलर्जी की जाँच तय नियमों से होती है। AI कभी सुरक्षा का फैसला नहीं करता।`,
    checkAgain: 'फिर से जाँचें',
    checking: 'जाँच हो रही है...',
    addOrEditMedicines: 'दवाइयाँ जोड़ें या बदलें',
    runningRules: 'तय सुरक्षा नियम चलाए जा रहे हैं...',
    serverUnreachable: 'सुरक्षा सर्वर उपलब्ध नहीं',
    checkedCount: (meds, allergies, name) =>
      `${name} के लिए ${meds} दवाइयों और ${allergies} एलर्जी की जाँच हुई।`,
    detailsHeading: (count) => `विवरण (${count})`,
    notYetVerified: 'अभी सत्यापित नहीं (Not yet verified)',
    whatLabel: 'क्या है',
    whyLabel: 'क्यों ज़रूरी है',
    whatToDoLabel: 'क्या करें',
    sourceLabel: 'स्रोत',
    sourcePending: 'स्रोत लिंक का सत्यापन बाकी है',
    includedMedicinesHeading: 'इस जाँच में शामिल दवाइयाँ',
    ingredientPrefix: 'घटक (Ingredient)',
    notInListGrey: 'हमारी जाँची सूची में नहीं (ग्रे)',
    badgeRed: 'लाल — रुकें और पूछें',
    badgeYellow: 'पीला — पहले जाँच लें',
    badgeGreen: 'हरा — सूची में जाँचा गया',
    badgeGrey: 'ग्रे — जाँच नहीं हो सकी',
    statusMessageRed:
      'अपने डॉक्टर या फ़ार्मासिस्ट से बात किए बिना ये दवाइयाँ साथ न लें।',
    statusMessageYellow:
      'ये दवाइयाँ लेने से पहले अपने डॉक्टर या फ़ार्मासिस्ट से पूछ लें।',
    statusMessageGrey:
      'हम हर दवाई की जाँच नहीं कर सके। कृपया अपने डॉक्टर या फ़ार्मासिस्ट से पुष्टि करें।',
    statusMessageUnreachable: 'हम अभी इसकी जाँच नहीं कर सके',
    greenMessage: (pairCount) =>
      `हमारी ${pairCount} जोड़ियों की जाँची सूची में कोई ज्ञात समस्या नहीं मिली। यह पूरी जाँच नहीं है।`,
    reasons: {
      interactionTitle: 'आपस में टकराने वाली दवाइयाँ',
      interactionWhat: (meds) => `${meds.join(' और ')} आपस में टकराती हैं।`,
      interactionWhy: (meds) =>
        `${meds.join(' और ')} साथ लेने से गंभीर स्वास्थ्य जोखिम बढ़ सकता है।`,
      interactionWhatToDo:
        'अपने डॉक्टर या फ़ार्मासिस्ट से बात किए बिना इन्हें साथ न लें।',
      duplicateTitle: 'एक ही घटक दो बार',
      duplicateWhat: (meds, ingredient) =>
        `${meds.join(' और ')} दोनों में ${ingredient} है।`,
      duplicateWhy: (ingredient) =>
        `${ingredient} वाली एक से ज़्यादा दवाइयाँ लेने से अनजाने में दोहरी खुराक हो सकती है।`,
      duplicateWhatToDo:
        'दोनों दवाइयाँ लेने से पहले अपने फ़ार्मासिस्ट या डॉक्टर से पूछ लें।',
      allergyTitle: 'एलर्जी चेतावनी',
      allergyWhat: (meds) =>
        `${meds.join(', ')} आपकी स्वास्थ्य प्रोफ़ाइल में दर्ज एलर्जी से मेल खाती है।`,
      allergyWhy:
        'जिस दवाई से आपको एलर्जी है, उसे लेने से गंभीर प्रतिक्रिया हो सकती है।',
      allergyWhatToDo:
        'अपने डॉक्टर या फ़ार्मासिस्ट से बात किए बिना यह दवाई न लें।',
      unknownTitle: 'हम इस दवाई की जाँच नहीं कर सके',
      unknownWhat: (meds) =>
        `"${meds.join(', ')}" हमारी जाँची गई दवाइयों की सूची में नहीं है।`,
      unknownWhy: 'अज्ञात दवाई को सुरक्षित नहीं माना जा सकता।',
      unknownWhatToDo:
        'कृपया अपने डॉक्टर या फ़ार्मासिस्ट से इस दवाई की जाँच करवाएँ।',
      unconfirmedTitle: 'दवाई के नाम की पुष्टि ज़रूरी है',
      unconfirmedWhat: (meds) =>
        `"${meds.join(', ')}" स्पष्ट नहीं है या अभी पक्का नहीं हुआ है।`,
      unconfirmedWhy: 'अस्पष्ट नाम से गलत दवाई की जाँच हो सकती है।',
      unconfirmedWhatToDo:
        'कृपया पत्ते या पर्चे से दवाई का सही नाम पहले पक्का करें।',
      emptyTitle: 'कोई दवाई दर्ज नहीं है',
      emptyWhat: 'जाँच के लिए कोई दवाई नहीं दी गई है।',
      emptyWhy: 'बिना कम से कम एक ज्ञात दवाई के हरा परिणाम नहीं दिया जा सकता।',
      emptyWhatToDo: 'कम से कम एक दवाई जोड़ें और फिर से जाँचें।',
      unreachableTitle: 'हम अभी इसकी जाँच नहीं कर सके',
      unreachableWhat: 'सुरक्षा जाँच सेवा से अभी संपर्क नहीं हो पा रहा है।',
      unreachableWhy:
        'तय नियम चलाए बिना हम यह नहीं बता सकते कि ये दवाइयाँ आपस में टकराती हैं या नहीं।',
      unreachableWhatToDo:
        'कृपया थोड़ी देर बाद फिर कोशिश करें या अपने फ़ार्मासिस्ट या डॉक्टर से पूछें।',
    },
  },
  emergency: {
    sheetTitle: 'आपातकालीन मदद',
    sheetDescription:
      'बिना साइन-इन के काम करता है। नंबर दबाएँ, फिर कॉल पक्का करें।',
    notAmbulanceNotice:
      'Paracetamol एम्बुलेंस सेवा नहीं है। मेडिकल आपातकाल में पहले 112 या 108 पर कॉल करें।',
    numbersHeading: 'आपातकालीन नंबर',
    service112Title: '112 पर कॉल करें — राष्ट्रीय आपातकाल',
    service112Subtitle: 'अखिल भारतीय मेडिकल, पुलिस और फायर हेल्पलाइन',
    service108Title: '108 पर कॉल करें — एम्बुलेंस',
    service108Subtitle: 'आपातकालीन मेडिकल एम्बुलेंस सेवा',
    confirmTapLabel: 'पक्का करें',
    confirmCallHeading: (num) => `क्या ${num} पर कॉल पक्का करें?`,
    confirmCallBody: (title) => `${title}। इससे आपका फ़ोन डायलर खुलेगा।`,
    callNowButton: (num) => `अभी ${num} पर कॉल करें`,
    cancelButton: 'रद्द करें',
    openCardButton: 'आपातकालीन स्वास्थ्य कार्ड खोलें',
    cardPageTitle: 'आपातकालीन स्वास्थ्य कार्ड',
    cardPageSubtitle:
      'आपातकाल में यह पेज डॉक्टर, पैरामेडिक या फ़ार्मासिस्ट को दिखाएँ। बिना साइन-इन के खुलता है।',
    printButton: 'यह कार्ड प्रिंट करें',
    openProfileButton: 'स्वास्थ्य प्रोफ़ाइल खोलें',
    printDemoNotice:
      'Demo data — यह केवल नमूना रिकॉर्ड है, असली मेडिकल दस्तावेज़ नहीं।',
    cardHeaderTag: 'Paracetamol आपातकालीन स्वास्थ्य कार्ड · Demo data',
    bloodGroupLabel: 'ब्लड ग्रुप',
    allergiesHeading: 'एलर्जी',
    noAllergies: 'कोई एलर्जी दर्ज नहीं है',
    conditionsHeading: 'स्वास्थ्य स्थितियाँ',
    medicinesHeading: 'चल रही दवाइयाँ',
    kidneyLiverHeading: 'किडनी और लिवर जानकारी',
    kidneyLabel: 'किडनी',
    liverLabel: 'लिवर',
    contactHeading: 'आपातकालीन संपर्क',
    footerNote:
      'असली खाते में आप खुद तय करते हैं कि आपके आपातकालीन कार्ड पर क्या दिखेगा।',
  },
};

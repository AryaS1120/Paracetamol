import type { AppTranslation } from './en';

export const MR_STRINGS: AppTranslation = {
  langCode: 'mr',
  speechLocale: 'mr-IN',
  speechLangPrefix: 'mr',
  languageDisplayName: 'मराठी (Marathi)',
  safetyTranslationReviewed: false,
  draftTranslationNotice: 'Draft translation, not yet reviewed (मसुदा भाषांतर, अद्याप तपासलेले नाही)',
  today: {
    title: 'आजची औषधे',
    dosesProgress: (taken, total, clock) =>
      `आज ${total} पैकी ${taken} डोस घेतले · अ‍ॅप वेळ ${clock}`,
    fastForward: 'वेळ 1 तास पुढे न्या',
    readAloud: 'आजची औषधे ऐका',
    stopReading: 'वाचणे थांबवा',
    noSpeechSupport: 'या ब्राउझरमध्ये वाचून दाखवण्याची सुविधा उपलब्ध नाही.',
    noVoiceForLanguage:
      'या डिव्हाइसमध्ये मराठी (Marathi) आवाज उपलब्ध नाही. तुम्ही डिव्हाइसच्या स्पीच सेटिंग्जमध्ये मराठी आवाज जोडू शकता.',
    readingNow: 'तुमचे पुढील औषध वाचून दाखवत आहे.',
    whatToTakeNow: 'आता कोणते औषध घ्यायचे',
    allDoneHeading: 'आजची सर्व ठरलेली औषधे झाली आहेत',
    allDoneBody: (name) =>
      `${name} साठी आज अजून कोणतेही औषध बाकी नाही. नोंदी या ब्राउझरमध्ये जतन झाल्या आहेत.`,
    iTookIt: 'मी घेतले',
    snooze15: '15 मिनिटांनी आठवण करा',
    skipThisDose: 'हा डोस वगळा',
    skipShort: 'वगळा',
    undo: 'मागे घ्या',
    dayPathHeading: 'सकाळपासून रात्रीपर्यंतची औषधे',
    dayPathSubtitle:
      'औषध घेतल्यावर "मी घेतले" दाबा. प्रत्येक नोंद वेळेसह या डिव्हाइसमध्ये जतन होते.',
    openSafetyWarnings: 'सुरक्षा सूचना पहा',
    checkingSafety: 'औषधांची सुरक्षा तपासणी सुरू आहे...',
    checkingSafetyBody: 'तुमच्या औषधांवर निश्चित वैद्यकीय नियम तपासले जात आहेत.',
    checkedMedicinesTitle: 'तपासलेली औषधे',
    viewHealthProfile: 'माझी आरोग्य प्रोफाइल पहा',
    allergyPrefix: 'अ‍ॅलर्जी',
    noAllergies: 'कोणतीही अ‍ॅलर्जी नोंदवलेली नाही',
    ageLabel: (age) => `वय ${age} वर्षे`,
    periods: {
      morning: { label: 'सकाळ', window: 'सकाळी 7:00 ते 11:00' },
      afternoon: { label: 'दुपार', window: 'दुपारी 12:00 ते 4:00' },
      evening: { label: 'संध्याकाळ', window: 'संध्याकाळी 5:00 ते 8:00' },
      night: { label: 'रात्र', window: 'रात्री 8:30 ते 10:30' },
    },
    status: {
      takenAt: (time) => `${time} वाजता घेतले`,
      taken: 'घेतले',
      missed: (mins, time) => `चुकले (${time} नंतर ${mins} मिनिटे उशीर)`,
      snoozedAt: (time) => `${time} वाजता पुढे ढकलले`,
      snoozed: 'पुढे ढकलले',
      skippedAt: (time) => `${time} वाजता वगळले`,
      skipped: 'वगळले',
      dueToday: 'आज घ्यायचे',
    },
    toast: {
      taken: (med) => `${med} घेतल्याची नोंद झाली.`,
      snoozed: (med) => `${med} साठी 15 मिनिटांनी पुन्हा आठवण येईल.`,
      skipped: (med) => `${med} आत्तासाठी वगळले.`,
      undone: 'शेवटची नोंद मागे घेतली.',
    },
    speechSummaryNext: (name, med, time, food) =>
      `${name} साठी पुढचे औषध: ${med}, वेळ ${time}. ${food}.`,
    speechSummaryAllDone: (name) =>
      `${name} साठी आजची सर्व ठरलेली औषधे पूर्ण झाली आहेत.`,
    foodNotes: {
      'After breakfast with plain water': 'नाश्त्यानंतर साध्या पाण्याबरोबर',
      'After lunch, only if knee aches': 'दुपारच्या जेवणानंतर, फक्त गुडघा दुखत असल्यास',
      'After evening tea or snack': 'संध्याकाळच्या चहा किंवा नाश्त्यानंतर',
      'After dinner, same time each night': 'रात्रीच्या जेवणानंतर, रोज एकाच वेळी',
      'After breakfast': 'नाश्त्यानंतर',
      'After dinner if sneezing starts': 'रात्रीच्या जेवणानंतर, शिंका सुरू झाल्यावर',
      'Before school, rinse mouth after': 'शाळेपूर्वी, नंतर तोंड स्वच्छ धुवा',
      'After dinner before bedtime': 'रात्रीच्या जेवणानंतर, झोपण्यापूर्वी',
    },
  },
  safety: {
    title: 'सुरक्षा सूचना',
    subtitle: (name) =>
      `${name} ची औषधे आणि अ‍ॅलर्जी निश्चित नियमांनी तपासली जातात. AI कधीही सुरक्षिततेचा निर्णय घेत नाही.`,
    checkAgain: 'पुन्हा तपासा',
    checking: 'तपासत आहे...',
    addOrEditMedicines: 'औषधे जोडा किंवा बदला',
    runningRules: 'निश्चित सुरक्षा नियम तपासले जात आहेत...',
    serverUnreachable: 'सुरक्षा सर्व्हर उपलब्ध नाही',
    checkedCount: (meds, allergies, name) =>
      `${name} साठी ${meds} औषधे आणि ${allergies} अ‍ॅलर्जी तपासल्या.`,
    detailsHeading: (count) => `तपशील (${count})`,
    notYetVerified: 'अद्याप पडताळलेले नाही (Not yet verified)',
    whatLabel: 'काय आहे',
    whyLabel: 'का महत्त्वाचे आहे',
    whatToDoLabel: 'काय करावे',
    sourceLabel: 'स्रोत',
    sourcePending: 'स्रोत दुवा वैद्यकीय पडताळणीच्या प्रतीक्षेत आहे',
    includedMedicinesHeading: 'या तपासणीतील औषधे',
    ingredientPrefix: 'घटक (Ingredient)',
    notInListGrey: 'आमच्या तपासलेल्या यादीत नाही (राखाडी)',
    badgeRed: 'लाल — थांबा आणि विचारा',
    badgeYellow: 'पिवळा — आधी तपासा',
    badgeGreen: 'हिरवा — यादीत तपासले',
    badgeGrey: 'राखाडी — तपासता आले नाही',
    statusMessageRed:
      'तुमच्या डॉक्टर किंवा फार्मासिस्टशी बोलल्याशिवाय ही औषधे एकत्र घेऊ नका.',
    statusMessageYellow:
      'ही औषधे घेण्यापूर्वी तुमच्या डॉक्टर किंवा फार्मासिस्टशी बोला.',
    statusMessageGrey:
      'आम्ही प्रत्येक औषध तपासू शकलो नाही. कृपया डॉक्टर किंवा फार्मासिस्टकडून खात्री करा.',
    statusMessageUnreachable: 'आम्ही आत्ता ही तपासणी करू शकलो नाही',
    greenMessage: (pairCount) =>
      `आमच्या ${pairCount} जोड्यांच्या तपासलेल्या यादीत कोणतीही ज्ञात अडचण आढळली नाही. ही संपूर्ण तपासणी नाही.`,
    reasons: {
      interactionTitle: 'एकमेकांना न चालणारी औषधे',
      interactionWhat: (meds) => `${meds.join(' आणि ')} एकमेकांना चालत नाहीत.`,
      interactionWhy: (meds) =>
        `${meds.join(' आणि ')} एकत्र घेतल्यास आरोग्याचा गंभीर धोका वाढू शकतो.`,
      interactionWhatToDo:
        'तुमच्या डॉक्टर किंवा फार्मासिस्टशी बोलल्याशिवाय ही औषधे एकत्र घेऊ नका.',
      duplicateTitle: 'एकच घटक दोनदा',
      duplicateWhat: (meds, ingredient) =>
        `${meds.join(' आणि ')} या दोन्हीमध्ये ${ingredient} आहे.`,
      duplicateWhy: (ingredient) =>
        `${ingredient} असलेली एकापेक्षा जास्त औषधे घेतल्यास नकळत दुप्पट डोस होऊ शकतो.`,
      duplicateWhatToDo:
        'दोन्ही औषधे घेण्यापूर्वी तुमच्या फार्मासिस्ट किंवा डॉक्टरांना विचारा.',
      allergyTitle: 'अ‍ॅलर्जी सूचना',
      allergyWhat: (meds) =>
        `${meds.join(', ')} तुमच्या आरोग्य प्रोफाइलमधील नोंदवलेल्या अ‍ॅलर्जीशी जुळते.`,
      allergyWhy:
        'ज्या औषधाची अ‍ॅलर्जी आहे ते घेतल्यास गंभीर त्रास होऊ शकतो.',
      allergyWhatToDo:
        'तुमच्या डॉक्टर किंवा फार्मासिस्टशी बोलल्याशिवाय हे औषध घेऊ नका.',
      unknownTitle: 'आम्ही हे औषध तपासू शकलो नाही',
      unknownWhat: (meds) =>
        `"${meds.join(', ')}" आमच्या तपासलेल्या औषधांच्या यादीत नाही.`,
      unknownWhy: 'माहिती नसलेले औषध सुरक्षित मानता येत नाही.',
      unknownWhatToDo:
        'कृपया तुमच्या डॉक्टर किंवा फार्मासिस्टकडून या औषधाची खात्री करून घ्या.',
      unconfirmedTitle: 'औषधाच्या नावाची खात्री आवश्यक आहे',
      unconfirmedWhat: (meds) =>
        `"${meds.join(', ')}" अस्पष्ट आहे किंवा अद्याप खात्री झालेली नाही.`,
      unconfirmedWhy: 'अस्पष्ट नावामुळे चुकीच्या औषधाची तपासणी होऊ शकते.',
      unconfirmedWhatToDo:
        'कृपया औषधाच्या पाकीटावरून किंवा चिठ्ठीवरून अचूक नाव आधी पक्के करा.',
      emptyTitle: 'कोणतेही औषध दिलेले नाही',
      emptyWhat: 'तपासणीसाठी कोणतेही औषधाचे नाव नाही.',
      emptyWhy: 'किमान एक ज्ञात औषध असल्याशिवाय हिरवा निकाल देता येत नाही.',
      emptyWhatToDo: 'किमान एक औषध जोडा आणि पुन्हा तपासा.',
      unreachableTitle: 'आम्ही आत्ता ही तपासणी करू शकलो नाही',
      unreachableWhat: 'सुरक्षा तपासणी सर्व्हरशी आत्ता संपर्क होऊ शकला नाही.',
      unreachableWhy:
        'निश्चित नियम न तपासता ही औषधे एकत्र सुरक्षित आहेत का हे सांगता येत नाही.',
      unreachableWhatToDo:
        'कृपया पुन्हा प्रयत्न करा किंवा तुमच्या फार्मासिस्ट किंवा डॉक्टरांना विचारा.',
    },
  },
  emergency: {
    sheetTitle: 'तातडीची मदत',
    sheetDescription:
      'साइन-इनशिवाय वापरता येते. नंबर दाबा, मग कॉल पक्का करा.',
    notAmbulanceNotice:
      'Paracetamol ही अ‍ॅम्ब्युलन्स सेवा नाही. वैद्यकीय आणीबाणीत आधी 112 किंवा 108 वर कॉल करा.',
    numbersHeading: 'आणीबाणीचे नंबर',
    service112Title: '112 वर कॉल करा — राष्ट्रीय आणीबाणी',
    service112Subtitle: 'संपूर्ण भारत वैद्यकीय, पोलीस आणि अग्निशमन हेल्पलाइन',
    service108Title: '108 वर कॉल करा — अ‍ॅम्ब्युलन्स',
    service108Subtitle: 'तातडीची वैद्यकीय अ‍ॅम्ब्युलन्स सेवा',
    confirmTapLabel: 'पक्का करा',
    confirmCallHeading: (num) => `${num} वर कॉल पक्का करायचा का?`,
    confirmCallBody: (title) => `${title}. यामुळे तुमचा फोन डायलर उघडेल.`,
    callNowButton: (num) => `आत्ता ${num} वर कॉल करा`,
    cancelButton: 'रद्द करा',
    openCardButton: 'आणीबाणी आरोग्य कार्ड उघडा',
    cardPageTitle: 'आणीबाणी आरोग्य कार्ड',
    cardPageSubtitle:
      'आणीबाणीत हे पान डॉक्टर, पॅरामेडिक किंवा फार्मासिस्टला दाखवा. साइन-इनशिवाय उघडते.',
    printButton: 'हे कार्ड प्रिंट करा',
    openProfileButton: 'आरोग्य प्रोफाइल उघडा',
    printDemoNotice:
      'Demo data — हा फक्त नमुना तपशील आहे, खरा वैद्यकीय कागदपत्र नाही.',
    cardHeaderTag: 'Paracetamol आणीबाणी आरोग्य कार्ड · Demo data',
    bloodGroupLabel: 'रक्तगट',
    allergiesHeading: 'अ‍ॅलर्जी',
    noAllergies: 'कोणतीही अ‍ॅलर्जी नोंदवलेली नाही',
    conditionsHeading: 'आरोग्य स्थिती',
    medicinesHeading: 'सध्याची औषधे',
    kidneyLiverHeading: 'किडनी आणि लिव्हर नोंदी',
    kidneyLabel: 'किडनी',
    liverLabel: 'लिव्हर',
    contactHeading: 'तातडीचा संपर्क',
    footerNote:
      'खऱ्या खात्यात तुमच्या आणीबाणी कार्डवर कोणती माहिती दिसायची हे तुम्ही ठरवता.',
  },
};

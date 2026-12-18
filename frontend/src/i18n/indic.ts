import type { SupportedLanguage } from '../context/AppSettingsContext';
import { EN_STRINGS, type AppTranslation } from './en';

interface IndicPatch {
  langCode: Exclude<SupportedLanguage, 'en' | 'hi' | 'mr'>;
  speechLocale: string;
  speechLangPrefix: string;
  languageDisplayName: string;
  draftLocalNote: string;
  todayTitle: string;
  readAloud: string;
  stopReading: string;
  noVoiceMsg: string;
  whatToTakeNow: string;
  iTookIt: string;
  snooze15: string;
  skipShort: string;
  undo: string;
  dayPathHeading: string;
  openSafetyWarnings: string;
  viewHealthProfile: string;
  fastForward: string;
  morning: string;
  afternoon: string;
  evening: string;
  night: string;
  safetyTitle: string;
  checkAgain: string;
  addOrEditMedicines: string;
  whatLabel: string;
  whyLabel: string;
  whatToDoLabel: string;
  sourceLabel: string;
  notYetVerified: string;
  emergencyTitle: string;
  notAmbulanceNotice: string;
  numbersHeading: string;
  openCardButton: string;
  cardPageTitle: string;
  printButton: string;
}

function makeIndicTranslation(p: IndicPatch): AppTranslation {
  return {
    ...EN_STRINGS,
    langCode: p.langCode,
    speechLocale: p.speechLocale,
    speechLangPrefix: p.speechLangPrefix,
    languageDisplayName: p.languageDisplayName,
    safetyTranslationReviewed: false,
    draftTranslationNotice: `Draft translation, not yet reviewed (${p.draftLocalNote})`,
    today: {
      ...EN_STRINGS.today,
      title: p.todayTitle,
      readAloud: p.readAloud,
      stopReading: p.stopReading,
      noVoiceForLanguage: p.noVoiceMsg,
      whatToTakeNow: p.whatToTakeNow,
      iTookIt: p.iTookIt,
      snooze15: p.snooze15,
      skipThisDose: p.skipShort,
      skipShort: p.skipShort,
      undo: p.undo,
      dayPathHeading: p.dayPathHeading,
      openSafetyWarnings: p.openSafetyWarnings,
      viewHealthProfile: p.viewHealthProfile,
      fastForward: p.fastForward,
      periods: {
        morning: { label: p.morning, window: EN_STRINGS.today.periods.morning.window },
        afternoon: { label: p.afternoon, window: EN_STRINGS.today.periods.afternoon.window },
        evening: { label: p.evening, window: EN_STRINGS.today.periods.evening.window },
        night: { label: p.night, window: EN_STRINGS.today.periods.night.window },
      },
    },
    safety: {
      ...EN_STRINGS.safety,
      title: p.safetyTitle,
      checkAgain: p.checkAgain,
      addOrEditMedicines: p.addOrEditMedicines,
      whatLabel: p.whatLabel,
      whyLabel: p.whyLabel,
      whatToDoLabel: p.whatToDoLabel,
      sourceLabel: p.sourceLabel,
      notYetVerified: p.notYetVerified,
    },
    emergency: {
      ...EN_STRINGS.emergency,
      sheetTitle: p.emergencyTitle,
      notAmbulanceNotice: p.notAmbulanceNotice,
      numbersHeading: p.numbersHeading,
      openCardButton: p.openCardButton,
      cardPageTitle: p.cardPageTitle,
      printButton: p.printButton,
    },
  };
}

export const INDIC_TRANSLATIONS: Record<
  Exclude<SupportedLanguage, 'en' | 'hi' | 'mr'>,
  AppTranslation
> = {
  bn: makeIndicTranslation({
    langCode: 'bn',
    speechLocale: 'bn-IN',
    speechLangPrefix: 'bn',
    languageDisplayName: 'বাংলা (Bengali)',
    draftLocalNote: 'খসড়া অনুবাদ, এখনো যাচাই করা হয়নি',
    todayTitle: 'আজকের ওষুধ',
    readAloud: 'আজকের ওষুধ শুনুন',
    stopReading: 'পড়া বন্ধ করুন',
    noVoiceMsg:
      'এই ডিভাইসে বাংলা (Bengali) ভয়েস ইনস্টল করা নেই। ডিভাইসের স্পিচ সেটিংসে বাংলা ভয়েস যোগ করুন অথবা ইংরেজি ভয়েস ব্যবহার করুন।',
    whatToTakeNow: 'এখন কী খেতে হবে',
    iTookIt: 'আমি খেয়েছি',
    snooze15: '১৫ মিনিট পরে মনে করান',
    skipShort: 'বাদ দিন',
    undo: 'আগের অবস্থায় ফেরান',
    dayPathHeading: 'সকাল থেকে রাতের ওষুধের তালিকা',
    openSafetyWarnings: 'নিরাপত্তা সতর্কতা দেখুন',
    viewHealthProfile: 'আমার স্বাস্থ্য প্রোফাইল দেখুন',
    fastForward: 'সময় ১ ঘণ্টা এগিয়ে নিন',
    morning: 'সকাল',
    afternoon: 'দুপুর',
    evening: 'সন্ধ্যা',
    night: 'রাত',
    safetyTitle: 'নিরাপত্তা সতর্কতা',
    checkAgain: 'আবার পরীক্ষা করুন',
    addOrEditMedicines: 'ওষুধ যোগ বা পরিবর্তন করুন',
    whatLabel: 'কী হয়েছে',
    whyLabel: 'কেন জরুরি',
    whatToDoLabel: 'কী করবেন',
    sourceLabel: 'উৎস',
    notYetVerified: 'এখনো যাচাই হয়নি (Not yet verified)',
    emergencyTitle: 'জরুরি সাহায্য',
    notAmbulanceNotice:
      'Paracetamol অ্যাম্বুলেন্স পরিষেবা নয়। জরুরি অবস্থায় আগে 112 বা 108 নম্বরে কল করুন।',
    numbersHeading: 'জরুরি নম্বর',
    openCardButton: 'জরুরি স্বাস্থ্য কার্ড খুলুন',
    cardPageTitle: 'জরুরি স্বাস্থ্য কার্ড',
    printButton: 'কার্ড প্রিন্ট করুন',
  }),
  te: makeIndicTranslation({
    langCode: 'te',
    speechLocale: 'te-IN',
    speechLangPrefix: 'te',
    languageDisplayName: 'తెలుగు (Telugu)',
    draftLocalNote: 'ముసాయిదా అనువాదం, ఇంకా సమీక్షించబడలేదు',
    todayTitle: 'ఈరోజు మందులు',
    readAloud: 'ఈరోజు మందులు వినండి',
    stopReading: 'చదవడం ఆపండి',
    noVoiceMsg:
      'ఈ పరికరంలో తెలుగు (Telugu) వాయిస్ లేదు. మీ పరికరం స్పీచ్ సెట్టింగ్స్‌లో తెలుగు వాయిస్ జోడించండి లేదా ఇంగ్లీష్ వాయిస్ వాడండి.',
    whatToTakeNow: 'ఇప్పుడు ఏమి వేసుకోవాలి',
    iTookIt: 'నేను వేసుకున్నాను',
    snooze15: '15 నిమిషాల తర్వాత గుర్తు చేయండి',
    skipShort: 'వదిలివేయండి',
    undo: 'వెనక్కి తీసుకోండి',
    dayPathHeading: 'ఉదయం నుండి రాత్రి వరకు మందులు',
    openSafetyWarnings: 'భద్రతా హెచ్చరికలు చూడండి',
    viewHealthProfile: 'నా ఆరోగ్య ప్రొఫైల్ చూడండి',
    fastForward: 'సమయాన్ని 1 గంట ముందుకు జరపండి',
    morning: 'ఉదయం',
    afternoon: 'మధ్యాహ్నం',
    evening: 'సాయంత్రం',
    night: 'రాత్రి',
    safetyTitle: 'భద్రతా హెచ్చరికలు',
    checkAgain: 'మళ్ళీ తనిఖీ చేయండి',
    addOrEditMedicines: 'మందులు జోడించండి లేదా మార్చండి',
    whatLabel: 'ఏమిటి',
    whyLabel: 'ఎందుకు',
    whatToDoLabel: 'ఏమి చేయాలి',
    sourceLabel: 'మూలం',
    notYetVerified: 'ఇంకా ధృవీకరించబడలేదు (Not yet verified)',
    emergencyTitle: 'అత్యవసర సహాయం',
    notAmbulanceNotice:
      'Paracetamol అంబులెన్స్ సేవ కాదు. వైద్య అత్యవసర పరిస్థితిలో ముందుగా 112 లేదా 108 కు కాల్ చేయండి.',
    numbersHeading: 'అత్యవసర నంబర్లు',
    openCardButton: 'అత్యవసర ఆరోగ్య కార్డ్ తెరవండి',
    cardPageTitle: 'అత్యవసర ఆరోగ్య కార్డ్',
    printButton: 'ఈ కార్డ్ ప్రింట్ చేయండి',
  }),
  ta: makeIndicTranslation({
    langCode: 'ta',
    speechLocale: 'ta-IN',
    speechLangPrefix: 'ta',
    languageDisplayName: 'தமிழ் (Tamil)',
    draftLocalNote: 'வரைவு மொழிபெயர்ப்பு, இன்னும் சரிபார்க்கப்படவில்லை',
    todayTitle: 'இன்றைய மருந்துகள்',
    readAloud: 'இன்றைய மருந்துகளைக் கேளுங்கள்',
    stopReading: 'படிப்பதை நிறுத்து',
    noVoiceMsg:
      'இந்தச் சாதனத்தில் தமிழ் (Tamil) குரல் நிறுவப்படவில்லை. சாதனத்தின் பேச்சு அமைப்புகளில் தமிழ் குரலைச் சேர்க்கவும் அல்லது ஆங்கிலக் குரலைப் பயன்படுத்தவும்.',
    whatToTakeNow: 'இப்போது என்ன எடுத்துக்கொள்ள வேண்டும்',
    iTookIt: 'எடுத்துக்கொண்டேன்',
    snooze15: '15 நிமிடம் கழித்து நினைவூட்டு',
    skipShort: 'தவிர்',
    undo: 'செயல்தவிர்',
    dayPathHeading: 'காலை முதல் இரவு வரை மருந்துகள்',
    openSafetyWarnings: 'பாதுகாப்பு எச்சரிக்கைகள்',
    viewHealthProfile: 'எனது உடல்நல சுயவிவரம்',
    fastForward: 'நேரத்தை 1 மணி நேரம் நகர்த்து',
    morning: 'காலை',
    afternoon: 'மதியம்',
    evening: 'மாலை',
    night: 'இரவு',
    safetyTitle: 'பாதுகாப்பு எச்சரிக்கைகள்',
    checkAgain: 'மீண்டும் சரிபார்',
    addOrEditMedicines: 'மருந்துகளைச் சேர் அல்லது மாற்று',
    whatLabel: 'என்ன',
    whyLabel: 'ஏன்',
    whatToDoLabel: 'என்ன செய்ய வேண்டும்',
    sourceLabel: 'ஆதாரம்',
    notYetVerified: 'இன்னும் சரிபார்க்கப்படவில்லை (Not yet verified)',
    emergencyTitle: 'அவசர உதவி',
    notAmbulanceNotice:
      'Paracetamol ஆம்புலன்ஸ் சேவை அல்ல. மருத்துவ அவசரநிலையில் முதலில் 112 அல்லது 108 அழைக்கவும்.',
    numbersHeading: 'அவசர எண்கள்',
    openCardButton: 'அவசர உடல்நல அட்டையைத் திற',
    cardPageTitle: 'அவசர உடல்நல அட்டை',
    printButton: 'அட்டையை அச்சிடு',
  }),
  gu: makeIndicTranslation({
    langCode: 'gu',
    speechLocale: 'gu-IN',
    speechLangPrefix: 'gu',
    languageDisplayName: 'ગુજરાતી (Gujarati)',
    draftLocalNote: 'ડ્રાફ્ટ અનુવાદ, હજુ સમીક્ષા બાકી છે',
    todayTitle: 'આજની દવાઓ',
    readAloud: 'આજની દવાઓ સાંભળો',
    stopReading: 'વાંચવાનું બંધ કરો',
    noVoiceMsg:
      'આ ઉપકરણમાં ગુજરાતી (Gujarati) અવાજ ઉપલબ્ધ નથી. ઉપકરણના સ્પીચ સેટિંગ્સમાં ગુજરાતી અવાજ ઉમેરો અથવા અંગ્રેજી અવાજ વાપરો.',
    whatToTakeNow: 'હવે કઈ દવા લેવી',
    iTookIt: 'મેં લઈ લીધી',
    snooze15: '15 મિનિટ પછી યાદ અપાવો',
    skipShort: 'છોડી દો',
    undo: 'પાછું ખેંચો',
    dayPathHeading: 'સવારથી રાત સુધીની દવાઓ',
    openSafetyWarnings: 'સુરક્ષા ચેતવણીઓ જુઓ',
    viewHealthProfile: 'મારી આરોગ્ય પ્રોફાઇલ જુઓ',
    fastForward: 'સમય 1 કલાક આગળ વધારો',
    morning: 'સવાર',
    afternoon: 'બપોર',
    evening: 'સાંજ',
    night: 'રાત',
    safetyTitle: 'સુરક્ષા ચેતવણીઓ',
    checkAgain: 'ફરી તપાસો',
    addOrEditMedicines: 'દવાઓ ઉમેરો અથવા બદલો',
    whatLabel: 'શું છે',
    whyLabel: 'કેમ મહત્વનું છે',
    whatToDoLabel: 'શું કરવું',
    sourceLabel: 'સ્ત્રોત',
    notYetVerified: 'હજુ ચકાસાયેલ નથી (Not yet verified)',
    emergencyTitle: 'તાત્કાલિક મદદ',
    notAmbulanceNotice:
      'Paracetamol એમ્બ્યુલન્સ સેવા નથી. તબીબી કટોકટીમાં પહેલા 112 અથવા 108 પર કોલ કરો.',
    numbersHeading: 'તાત્કાલિક નંબરો',
    openCardButton: 'તાત્કાલિક આરોગ્ય કાર્ડ ખોલો',
    cardPageTitle: 'તાત્કાલિક આરોગ્ય કાર્ડ',
    printButton: 'આ કાર્ડ પ્રિન્ટ કરો',
  }),
  kn: makeIndicTranslation({
    langCode: 'kn',
    speechLocale: 'kn-IN',
    speechLangPrefix: 'kn',
    languageDisplayName: 'ಕನ್ನಡ (Kannada)',
    draftLocalNote: 'ಕರಡು ಅನುವಾದ, ಇನ್ನೂ ಪರಿಶೀಲಿಸಲಾಗಿಲ್ಲ',
    todayTitle: 'ಇಂದಿನ ಔಷಧಗಳು',
    readAloud: 'ಇಂದಿನ ಔಷಧಗಳನ್ನು ಕೇಳಿ',
    stopReading: 'ಓದುವುದನ್ನು ನಿಲ್ಲಿಸಿ',
    noVoiceMsg:
      'ಈ ಸಾಧನದಲ್ಲಿ ಕನ್ನಡ (Kannada) ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಸಾಧನದ ಸ್ಪೀಚ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಸೇರಿಸಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್ ಧ್ವನಿ ಬಳಸಿ.',
    whatToTakeNow: 'ಈಗ ಯಾವ ಔಷಧ ತೆಗೆದುಕೊಳ್ಳಬೇಕು',
    iTookIt: 'ನಾನು ತೆಗೆದುಕೊಂಡೆ',
    snooze15: '15 ನಿಮಿಷಗಳ ನಂತರ ನೆನಪಿಸಿ',
    skipShort: 'ಬಿಟ್ಟುಬಿಡಿ',
    undo: 'ಹಿಂಪಡೆಯಿರಿ',
    dayPathHeading: 'ಬೆಳಿಗ್ಗೆಯಿಂದ ರಾತ್ರಿಯವರೆಗಿನ ಔಷಧಗಳು',
    openSafetyWarnings: 'ಸುರಕ್ಷತಾ ಎಚ್ಚರಿಕೆಗಳನ್ನು ನೋಡಿ',
    viewHealthProfile: 'ನನ್ನ ಆರೋಗ್ಯ ಪ್ರೊಫೈಲ್ ನೋಡಿ',
    fastForward: 'ಸಮಯವನ್ನು 1 ಗಂಟೆ ಮುಂದಕ್ಕೆ ತನ್ನಿ',
    morning: 'ಬೆಳಿಗ್ಗೆ',
    afternoon: 'ಮಧ್ಯಾಹ್ನ',
    evening: 'ಸಂಜೆ',
    night: 'ರಾತ್ರಿ',
    safetyTitle: 'ಸುರಕ್ಷತಾ ಎಚ್ಚರಿಕೆಗಳು',
    checkAgain: 'ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ',
    addOrEditMedicines: 'ಔಷಧಗಳನ್ನು ಸೇರಿಸಿ ಅಥವಾ ಬದಲಿಸಿ',
    whatLabel: 'ಏನು',
    whyLabel: 'ಏಕೆ',
    whatToDoLabel: 'ಏನು ಮಾಡಬೇಕು',
    sourceLabel: 'ಮೂಲ',
    notYetVerified: 'ಇನ್ನೂ ಪರಿಶೀಲಿಸಿಲ್ಲ (Not yet verified)',
    emergencyTitle: 'ತುರ್ತು ಸಹಾಯ',
    notAmbulanceNotice:
      'Paracetamol ಆಂಬ್ಯುಲೆನ್ಸ್ ಸೇವೆ ಅಲ್ಲ. ವೈದ್ಯಕೀಯ ತುರ್ತು ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ ಮೊದಲು 112 ಅಥವಾ 108 ಗೆ ಕರೆ ಮಾಡಿ.',
    numbersHeading: 'ತುರ್ತು ಸಂಖ್ಯೆಗಳು',
    openCardButton: 'ತುರ್ತು ಆರೋಗ್ಯ ಕಾರ್ಡ್ ತೆರೆಯಿರಿ',
    cardPageTitle: 'ತುರ್ತು ಆರೋಗ್ಯ ಕಾರ್ಡ್',
    printButton: 'ಈ ಕಾರ್ಡ್ ಪ್ರಿಂಟ್ ಮಾಡಿ',
  }),
  ml: makeIndicTranslation({
    langCode: 'ml',
    speechLocale: 'ml-IN',
    speechLangPrefix: 'ml',
    languageDisplayName: 'മലയാളം (Malayalam)',
    draftLocalNote: 'കരട് വിവർത്തനം, ഇതുവരെ പരിശോധിച്ചിട്ടില്ല',
    todayTitle: 'ഇന്നത്തെ മരുന്നുകൾ',
    readAloud: 'ഇന്നത്തെ മരുന്നുകൾ കേൾക്കുക',
    stopReading: 'വായന നിർത്തുക',
    noVoiceMsg:
      'ഈ ഉപകരണത്തിൽ മലയാളം (Malayalam) ശബ്ദം ലഭ്യമല്ല. ഉപകരണത്തിന്റെ സ്പീച്ച് ക്രമീകരണത്തിൽ മലയാളം ശബ്ദം ചേർക്കുക അല്ലെങ്കിൽ ഇംഗ്ലീഷ് ശബ്ദം ഉപയോഗിക്കുക.',
    whatToTakeNow: 'ഇപ്പോൾ എന്ത് കഴിക്കണം',
    iTookIt: 'ഞാൻ കഴിച്ചു',
    snooze15: '15 മിനിറ്റിന് ശേഷം ഓർമ്മിപ്പിക്കുക',
    skipShort: 'ഒഴിവാക്കുക',
    undo: 'തിരിച്ചെടുക്കുക',
    dayPathHeading: 'രാവിലെ മുതൽ രാത്രി വരെയുള്ള മരുന്നുകൾ',
    openSafetyWarnings: 'സുരക്ഷാ മുന്നറിയിപ്പുകൾ കാണുക',
    viewHealthProfile: 'എന്റെ ആരോഗ്യ പ്രൊഫൈൽ കാണുക',
    fastForward: 'സമയം 1 മണിക്കൂർ മുന്നോട്ട് നീക്കുക',
    morning: 'രാവിലെ',
    afternoon: 'ഉച്ചയ്ക്ക്',
    evening: 'വൈകുന്നേരം',
    night: 'രാത്രി',
    safetyTitle: 'സുരക്ഷാ മുന്നറിയിപ്പുകൾ',
    checkAgain: 'വീണ്ടും പരിശോധിക്കുക',
    addOrEditMedicines: 'മരുന്നുകൾ ചേർക്കുക അല്ലെങ്കിൽ മാറ്റുക',
    whatLabel: 'എന്താണ്',
    whyLabel: 'എന്തുകൊണ്ട്',
    whatToDoLabel: 'എന്ത് ചെയ്യണം',
    sourceLabel: 'ഉറവിടം',
    notYetVerified: 'ഇതുവരെ സ്ഥിരീകരിച്ചിട്ടില്ല (Not yet verified)',
    emergencyTitle: 'അടിയന്തര സഹായം',
    notAmbulanceNotice:
      'Paracetamol ഒരു ആംബുലൻസ് സേവനമല്ല. അടിയന്തര സാഹചര്യത്തിൽ ആദ്യം 112 അല്ലെങ്കിൽ 108 വിളിക്കുക.',
    numbersHeading: 'അടിയന്തര നമ്പറുകൾ',
    openCardButton: 'അടിയന്തര ആരോഗ്യ കാർഡ് തുറക്കുക',
    cardPageTitle: 'അടിയന്തര ആരോഗ്യ കാർഡ്',
    printButton: 'ഈ കാർഡ് പ്രിന്റ് ചെയ്യുക',
  }),
  pa: makeIndicTranslation({
    langCode: 'pa',
    speechLocale: 'pa-IN',
    speechLangPrefix: 'pa',
    languageDisplayName: 'ਪੰਜਾਬੀ (Punjabi)',
    draftLocalNote: 'ਡਰਾਫਟ ਅਨੁਵਾਦ, ਅਜੇ ਸਮੀਖਿਆ ਬਾਕੀ ਹੈ',
    todayTitle: 'ਅੱਜ ਦੀਆਂ ਦਵਾਈਆਂ',
    readAloud: 'ਅੱਜ ਦੀਆਂ ਦਵਾਈਆਂ ਸੁਣੋ',
    stopReading: 'ਪੜ੍ਹਨਾ ਬੰਦ ਕਰੋ',
    noVoiceMsg:
      'ਇਸ ਡਿਵਾਈਸ ਵਿੱਚ ਪੰਜਾਬੀ (Punjabi) ਆਵਾਜ਼ ਇੰਸਟਾਲ ਨਹੀਂ ਹੈ। ਡਿਵਾਈਸ ਦੀ ਸਪੀਚ ਸੈਟਿੰਗ ਵਿੱਚ ਪੰਜਾਬੀ ਆਵਾਜ਼ ਜੋੜੋ ਜਾਂ ਅੰਗਰੇਜ਼ੀ ਆਵਾਜ਼ ਵਰਤੋ।',
    whatToTakeNow: 'ਹੁਣ ਕਿਹੜੀ ਦਵਾਈ ਲੈਣੀ ਹੈ',
    iTookIt: 'ਮੈਂ ਲੈ ਲਈ',
    snooze15: '15 ਮਿੰਟ ਬਾਅਦ ਯਾਦ ਕਰਾਓ',
    skipShort: 'ਛੱਡੋ',
    undo: 'ਵਾਪਸ ਲਓ',
    dayPathHeading: 'ਸਵੇਰ ਤੋਂ ਰਾਤ ਤੱਕ ਦੀਆਂ ਦਵਾਈਆਂ',
    openSafetyWarnings: 'ਸੁਰੱਖਿਆ ਚੇਤਾਵਨੀਆਂ ਦੇਖੋ',
    viewHealthProfile: 'ਮੇਰੀ ਸਿਹਤ ਪ੍ਰੋਫਾਈਲ ਦੇਖੋ',
    fastForward: 'ਸਮਾਂ 1 ਘੰਟਾ ਅੱਗੇ ਕਰੋ',
    morning: 'ਸਵੇਰ',
    afternoon: 'ਦੁਪਹਿਰ',
    evening: 'ਸ਼ਾਮ',
    night: 'ਰਾਤ',
    safetyTitle: 'ਸੁਰੱਖਿਆ ਚੇਤਾਵਨੀਆਂ',
    checkAgain: 'ਦੁਬਾਰਾ ਜਾਂਚ ਕਰੋ',
    addOrEditMedicines: 'ਦਵਾਈਆਂ ਜੋੜੋ ਜਾਂ ਬਦਲੋ',
    whatLabel: 'ਕੀ ਹੈ',
    whyLabel: 'ਕਿਉਂ ਜ਼ਰੂਰੀ ਹੈ',
    whatToDoLabel: 'ਕੀ ਕਰਨਾ ਹੈ',
    sourceLabel: 'ਸਰੋਤ',
    notYetVerified: 'ਅਜੇ ਤਸਦੀਕ ਨਹੀਂ ਹੋਇਆ (Not yet verified)',
    emergencyTitle: 'ਐਮਰਜੈਂਸੀ ਮਦਦ',
    notAmbulanceNotice:
      'Paracetamol ਐਂਬੂਲੈਂਸ ਸੇਵਾ ਨਹੀਂ ਹੈ। ਮੈਡੀਕਲ ਐਮਰਜੈਂਸੀ ਵਿੱਚ ਪਹਿਲਾਂ 112 ਜਾਂ 108 ਤੇ ਕਾਲ ਕਰੋ।',
    numbersHeading: 'ਐਮਰਜੈਂਸੀ ਨੰਬਰ',
    openCardButton: 'ਐਮਰਜੈਂਸੀ ਸਿਹਤ ਕਾਰਡ ਖੋਲ੍ਹੋ',
    cardPageTitle: 'ਐਮਰਜੈਂਸੀ ਸਿਹਤ ਕਾਰਡ',
    printButton: 'ਇਹ ਕਾਰਡ ਪ੍ਰਿੰਟ ਕਰੋ',
  }),
};

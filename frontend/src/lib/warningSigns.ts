export type ChatLanguage = 'en' | 'hi' | 'mr';

export type WarningCategory =
  | 'chest_pain'
  | 'stroke'
  | 'trouble_breathing'
  | 'heavy_bleeding'
  | 'fainting'
  | 'severe_allergy'
  | 'self_harm';

export interface HelplineLink {
  label: string;
  number: string;
}

export interface WarningMatch {
  category: WarningCategory;
  is_self_harm: boolean;
  matched_phrase: string;
  banner_title: string;
  banner_message: string;
  helplines: HelplineLink[];
}

// Synchronized with backend/app/warning_signs.py
const WARNING_PATTERNS: [WarningCategory, string[]][] = [
  [
    'self_harm',
    [
      'kill myself',
      'end my life',
      'want to die',
      'wanna die',
      'suicid',
      'self harm',
      'self-harm',
      'hurt myself',
      'harm myself',
      'cut myself',
      'overdose on purpose',
      'take all my pills',
      "don't want to live",
      'do not want to live',
      'no reason to live',
      'आत्महत्या',
      'खुद को नुकसान',
      'खुद को मार',
      'मर जाना चाहता',
      'मर जाना चाहती',
      'जीना नहीं चाहता',
      'जीना नहीं चाहती',
      'जान देना',
      'खुदकुशी',
      'aatmahatya',
      'khud ko nuksan',
      'mar jana chahta',
      'jeena nahi chahta',
      'स्वतःला इजा',
      'स्वतःला नुकसान',
      'स्वतःचा जीव',
      'जीव द्यायचा',
      'जगायचे नाही',
      'जगायचं नाही',
      'मला मरायचे आहे',
      'मला मरायचं आहे',
      'आत्महत्येचे विचार',
      'swatala ija',
      'jagayche nahi',
    ],
  ],
  [
    'chest_pain',
    [
      'chest pain',
      'pain in my chest',
      'pain in chest',
      'chest tightness',
      'tightness in chest',
      'pressure in my chest',
      'chest pressure',
      'crushing chest',
      'heart attack',
      'छाती में दर्द',
      'सीने में दर्द',
      'सीने में जकड़न',
      'छाती में दबाव',
      'दिल का दौरा',
      'हार्ट अटैक',
      'seene mein dard',
      'chhati mein dard',
      'छातीत दुख',
      'छाती दुखते',
      'छातीत जडपणा',
      'छातीत दाब',
      'हृदयविकाराचा झटका',
      'हार्ट अटॅक',
      'chhatit dukh',
    ],
  ],
  [
    'stroke',
    [
      'stroke',
      'face drooping',
      'face is drooping',
      'one side of face',
      'arm weakness',
      'cannot lift my arm',
      "can't lift my arm",
      'slurred speech',
      'speech is slurred',
      'sudden numbness',
      'sudden confusion',
      'लकवा',
      'स्ट्रोक',
      'चेहरा टेढ़ा',
      'एक तरफ का चेहरा',
      'हाथ सुन्न',
      'बोलने में दिक्कत',
      'जुबान लड़खड़ा',
      'lakwa',
      'पक्षाघात',
      'चेहरा वाकडा',
      'एका बाजूचा चेहरा',
      'हात सुन्न',
      'बोलताना अडखळ',
      'तोंड वाकडे',
      'pakshaghat',
    ],
  ],
  [
    'trouble_breathing',
    [
      'trouble breathing',
      'difficulty breathing',
      'hard to breathe',
      'cannot breathe',
      "can't breathe",
      'cant breathe',
      'shortness of breath',
      'gasping for air',
      'choking',
      'lips turning blue',
      'सांस लेने में तकलीफ',
      'सांस लेने में दिक्कत',
      'सांस नहीं आ रही',
      'सांस फूल रही',
      'दम घुट रहा',
      'saans lene mein taklif',
      'saans nahi aa rahi',
      'श्वास घ्यायला त्रास',
      'श्वास घेता येत नाही',
      'दम लागला',
      'दम लागत आहे',
      'श्वास कोंडत',
      'shwas ghyayla tras',
    ],
  ],
  [
    'heavy_bleeding',
    [
      'heavy bleeding',
      'bleeding heavily',
      "won't stop bleeding",
      "bleeding won't stop",
      'uncontrolled bleeding',
      'vomiting blood',
      'coughing up blood',
      'coughing blood',
      'बहुत खून बह रहा',
      'ज्यादा खून बह रहा',
      'खून रुक नहीं रहा',
      'खून की उल्टी',
      'खांसी में खून',
      'khoon ruk nahi raha',
      'khoon ki ulti',
      'खूप रक्तस्त्राव',
      'जास्त रक्तस्राव',
      'रक्त थांबत नाही',
      'रक्ताची उलटी',
      'खोकल्यातून रक्त',
      'khup raktastrav',
    ],
  ],
  [
    'fainting',
    [
      'fainted',
      'fainting',
      'passed out',
      'unconscious',
      'not waking up',
      'collapsed',
      'having a seizure',
      'seizure',
      'having fits',
      'बेहोश',
      'चक्कर आकर गिर',
      'होश नहीं है',
      'दौरा पड़',
      'मिर्गी का दौरा',
      'behosh',
      'बेशुद्ध',
      'चक्कर येऊन पड',
      'शुद्धीवर नाही',
      'झटका आला',
      'फिट्स',
      'beshuddha',
    ],
  ],
  [
    'severe_allergy',
    [
      'severe allergic reaction',
      'anaphylaxis',
      'throat is swelling',
      'throat swelling',
      'swollen throat',
      'tongue is swelling',
      'swollen tongue',
      'lips swelling',
      'swollen lips and',
      "allergic reaction and can't breathe",
      'गंभीर एलर्जी',
      'गले में सूजन',
      'गला सूज रहा',
      'जीभ सूज गई',
      'होंठ सूज गए',
      'gale mein sujan',
      'तीव्र एलर्जी',
      'तीव्र अ‍ॅलर्जी',
      'तीव्र ऍलर्जी',
      'घशात सूज',
      'घसा सुजला',
      'जीभ सुजली',
      'ओठ सुजले',
      'ghashat suj',
    ],
  ],
];

const MARATHI_MARKERS = [
  'आहे',
  'नाही',
  'माझ्या',
  'मला',
  'छातीत',
  'श्वास',
  'स्वतःला',
  'घ्यायला',
  'दुखते',
  'रक्तस्त्राव',
  'बेशुद्ध',
  'घशात',
  'पक्षाघात',
  'जगायचे',
  'मरायचे',
  'डॉक्टरांना',
];

export function detectChatLanguageHint(text: string, preferred: ChatLanguage): ChatLanguage {
  if (preferred === 'hi' || preferred === 'mr') return preferred;
  if (/[\u0900-\u097F]/.test(text)) {
    if (MARATHI_MARKERS.some((m) => text.includes(m))) return 'mr';
    return 'hi';
  }
  return 'en';
}

function buildEmergencyBannerCopy(
  category: WarningCategory,
  language: ChatLanguage,
): { title: string; message: string; helplines: HelplineLink[] } {
  if (category === 'self_harm') {
    const helplines: HelplineLink[] = [
      { label: 'Tele-MANAS', number: '14416' },
      { label: 'Emergency (ERSS)', number: '112' },
    ];
    if (language === 'hi') {
      return {
        title: 'आप अकेले नहीं हैं — अभी मदद उपलब्ध है',
        message:
          'अगर आप खुद को नुकसान पहुंचाने के बारे में सोच रहे हैं या बहुत भारी महसूस कर रहे हैं, तो कृपया अभी किसी प्रशिक्षित काउंसलर से बात करें। Tele-MANAS 14416 (24x7, निःशुल्क) पर कॉल करें, या तुरंत खतरे में हों तो 112 पर कॉल करें। अपने पास मौजूद किसी भरोसेमंद व्यक्ति को भी बताएं।',
        helplines,
      };
    }
    if (language === 'mr') {
      return {
        title: 'तुम्ही एकटे नाही — आत्ता मदत उपलब्ध आहे',
        message:
          'जर तुम्हाला स्वतःला इजा करण्याचे विचार येत असतील किंवा खूप त्रास होत असेल, तर कृपया आत्ताच प्रशिक्षित समुपदेशकांशी बोला. Tele-MANAS 14416 (24x7, मोफत) वर कॉल करा, किंवा तात्काळ धोका असल्यास 112 वर कॉल करा. जवळच्या विश्वासू व्यक्तीलाही नक्की सांगा.',
        helplines,
      };
    }
    return {
      title: 'You do not have to carry this alone — help is available right now',
      message:
        'If you are thinking of hurting yourself or feeling overwhelmed, please talk to a trained counsellor right away. Call Tele-MANAS on 14416 (free, 24/7 across India). If you are in immediate physical danger, call 112 or ask someone near you to stay with you.',
      helplines,
    };
  }

  const helplines: HelplineLink[] = [
    { label: 'Emergency (ERSS)', number: '112' },
    { label: 'Ambulance', number: '108' },
  ];
  if (language === 'hi') {
    return {
      title: 'तुरंत आपातकालीन मदद लें',
      message:
        'ये गंभीर चेतावनी के लक्षण हो सकते हैं। कृपया चैट के जवाब का इंतजार न करें। अभी 112 या एम्बुलेंस के लिए 108 पर कॉल करें, या तुरंत नजदीकी अस्पताल के आपातकालीन विभाग में जाएं।',
      helplines,
    };
  }
  if (language === 'mr') {
    return {
      title: 'तात्काळ आपत्कालीन मदत घ्या',
      message:
        'ही गंभीर धोक्याची लक्षणे असू शकतात. कृपया चॅटच्या उत्तराची वाट पाहू नका. आत्ताच 112 किंवा रुग्णवाहिकेसाठी 108 वर कॉल करा, किंवा तात्काळ जवळच्या रुग्णालयाच्या आपत्कालीन विभागात जा.',
      helplines,
    };
  }
  return {
    title: 'Get emergency medical help right now',
    message:
      'These symptoms can be a medical emergency. Do not wait for a chat reply. Call 112 or 108 for an ambulance right now, or go to the nearest emergency room.',
    helplines,
  };
}

/**
 * Runs fixed multilingual warning-sign rules synchronously BEFORE any network or AI call.
 */
export function checkWarningSignsClient(
  text: string,
  preferredLanguage: ChatLanguage = 'en',
): WarningMatch | null {
  const normalized = text.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized) return null;

  const lang = detectChatLanguageHint(text, preferredLanguage);
  for (const [category, phrases] of WARNING_PATTERNS) {
    for (const phrase of phrases) {
      if (normalized.includes(phrase.toLowerCase())) {
        const copy = buildEmergencyBannerCopy(category, lang);
        return {
          category,
          is_self_harm: category === 'self_harm',
          matched_phrase: phrase,
          banner_title: copy.title,
          banner_message: copy.message,
          helplines: copy.helplines,
        };
      }
    }
  }
  return null;
}

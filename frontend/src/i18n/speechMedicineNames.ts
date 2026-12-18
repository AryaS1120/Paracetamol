import type { SupportedLanguage } from '../context/AppSettingsContext';

/**
 * Phonetic local-script mapping for DEMO medicine names, used ONLY when
 * generating SpeechSynthesisUtterance text. On-screen medicine names always
 * remain in English for clinical safety.
 */
const SPEECH_MEDICINE_MAP: Record<'hi' | 'mr', Record<string, string>> = {
  hi: {
    'amlodipine 5 mg': 'अम्लोडिपिन 5 मिलीग्राम',
    'dolo 650': 'डोलो 650',
    'shelcal 500': 'शेलकैल 500',
    'warfarin 2 mg': 'वारफ़रिन 2 मिलीग्राम',
    warfarin: 'वारफ़रिन',
    ibuprofen: 'इबुप्रोफेन',
    crocin: 'क्रोसिन',
    calpol: 'कैलपोल',
    amoxicillin: 'अमॉक्सिसिलिन',
    paracetamol: 'पैरासिटामोल',
    'vitamin d3 60k': 'विटामिन डी 3',
    'cetirizine 10 mg': 'सेटिरिज़िन 10 मिलीग्राम',
    'salbutamol inhaler': 'सैल्बुटामोल इनहेलर',
    'montelukast 5 mg': 'मोंटेलुकास्ट 5 मिलीग्राम',
  },
  mr: {
    'amlodipine 5 mg': 'अ‍ॅम्लोडिपिन 5 मिलीग्राम',
    'dolo 650': 'डोलो 650',
    'shelcal 500': 'शेलकॅल 500',
    'warfarin 2 mg': 'वॉरफेरिन 2 मिलीग्राम',
    warfarin: 'वॉरफेरिन',
    ibuprofen: 'इबुप्रोफेन',
    crocin: 'क्रोसिन',
    calpol: 'कॅलपॉल',
    amoxicillin: 'अमॉक्सिसिलिन',
    paracetamol: 'पॅरासिटामॉल',
    'vitamin d3 60k': 'व्हिटॅमिन डी 3',
    'cetirizine 10 mg': 'सेटिरिझिन 10 मिलीग्राम',
    'salbutamol inhaler': 'सॅल्ब्युटामॉल इनहेलर',
    'montelukast 5 mg': 'मॉन्टेलुकास्ट 5 मिलीग्राम',
  },
};

export function formatMedicineForSpeech(
  name: string,
  language: SupportedLanguage,
): string {
  if (language !== 'hi' && language !== 'mr') return name;
  const key = name.trim().toLowerCase();
  return SPEECH_MEDICINE_MAP[language][key] ?? name;
}

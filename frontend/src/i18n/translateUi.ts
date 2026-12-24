import { HI_UI_STRINGS } from './hi.ts';
import { MR_UI_STRINGS } from './mr.ts';

export type UiTargetLang = 'hi' | 'mr';

function normalizeKey(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function getDict(lang: UiTargetLang): Record<string, string> {
  return lang === 'hi' ? HI_UI_STRINGS : MR_UI_STRINGS;
}

/**
 * Translate dynamic interpolated strings (counts, ages, next-dose strips,
 * adherence percentages, stock counts, step counters) while keeping all
 * medicine names, brand names, and proper nouns intact in English.
 */
function translateDynamicPattern(key: string, lang: UiTargetLang): string | null {
  const isHi = lang === 'hi';
  let m: RegExpMatchArray | null;

  // "N doses left today" / "1 dose left today"
  if ((m = key.match(/^(\d+)\s+doses?\s+left today$/i))) {
    const n = m[1];
    return isHi ? `आज ${n} खुराकें बाकी` : `आज ${n} डोस शिल्लक`;
  }

  // "Next: <medicine> at <time>" (keeps medicine name in English)
  if ((m = key.match(/^Next:\s+(.+?)\s+at\s+(.+)$/i))) {
    return isHi ? `अगली दवा: ${m[1]} (${m[2]} बजे)` : `पुढील औषध: ${m[1]} (${m[2]} वाजता)`;
  }

  // "N warning(s)"
  if ((m = key.match(/^(\d+)\s+warnings?$/i))) {
    return isHi ? `${m[1]} चेतावनियाँ` : `${m[1]} इशारे`;
  }

  // "N medicine(s)" / "N medicine(s) checked"
  if ((m = key.match(/^(\d+)\s+medicines?\s+checked$/i))) {
    return isHi ? `${m[1]} दवाइयों की जांच हुई` : `${m[1]} औषधांची तपासणी झाली`;
  }
  if ((m = key.match(/^(\d+)\s+medicines?$/i))) {
    return isHi ? `${m[1]} दवाइयाँ` : `${m[1]} औषधे`;
  }

  // "Saved medicines (N)"
  if ((m = key.match(/^Saved medicines \((\d+)\)$/i))) {
    return isHi ? `सहेजी गई दवाइयाँ (${m[1]})` : `जतन केलेली औषधे (${m[1]})`;
  }

  // "Saved medicines for <name>."
  if ((m = key.match(/^Saved medicines for (.+?)\.?$/i))) {
    return isHi ? `${m[1]} के लिए सहेजी गई दवाइयाँ।` : `${m[1]} साठी जतन केलेली औषधे.`;
  }

  // "N low stock" / "N low"
  if ((m = key.match(/^(\d+)\s+low stock$/i))) {
    return isHi ? `${m[1]} कम स्टॉक` : `${m[1]} कमी साठा`;
  }
  if ((m = key.match(/^(\d+)\s+low$/i))) {
    return isHi ? `${m[1]} कम` : `${m[1]} कमी`;
  }

  // "N tablets left" / "N days left"
  if ((m = key.match(/^(\d+)\s+tablets?\s+left$/i))) {
    return isHi ? `${m[1]} गोलियाँ बाकी` : `${m[1]} गोळ्या शिल्लक`;
  }
  if ((m = key.match(/^(\d+)\s+days?\s+left$/i))) {
    return isHi ? `${m[1]} दिन बाकी` : `${m[1]} दिवस शिल्लक`;
  }

  // "N missed dose(s)"
  if ((m = key.match(/^(\d+)\s+missed doses?$/i))) {
    return isHi ? `${m[1]} छूटी हुई खुराक` : `${m[1]} चुकलेला डोस`;
  }

  // "N allergy" / "N allergies"
  if ((m = key.match(/^(\d+)\s+allerg(?:y|ies)$/i))) {
    return isHi ? `${m[1]} एलर्जी` : `${m[1]} अ‍ॅलर्जी`;
  }

  // "N family members"
  if ((m = key.match(/^(\d+)\s+family members?$/i))) {
    return isHi ? `${m[1]} परिवार के सदस्य` : `${m[1]} कुटुंबातील सदस्य`;
  }

  // "N% 7-day adherence"
  if ((m = key.match(/^(\d+)%\s+7-day adherence$/i))) {
    return isHi ? `${m[1]}% 7-दिन की नियमितता` : `${m[1]}% 7-दिवसांची नियमितता`;
  }

  // "N% of doses on time"
  if ((m = key.match(/^(\d+)%\s+of doses on time$/i))) {
    return isHi ? `${m[1]}% खुराकें समय पर` : `${m[1]}% डोस वेळेवर`;
  }

  // "N hospital visits this year"
  if ((m = key.match(/^(\d+)\s+hospital visits? this year$/i))) {
    return isHi ? `इस वर्ष ${m[1]} बार अस्पताल जाना पड़ा` : `या वर्षी ${m[1]} वेळा रुग्णालयात जावे लागले`;
  }

  // "Age N"
  if ((m = key.match(/^Age\s+(\d+)$/i))) {
    return isHi ? `उम्र ${m[1]}` : `वय ${m[1]}`;
  }

  // "Checked for <name>"
  if ((m = key.match(/^Checked for (.+)$/i))) {
    return isHi ? `${m[1]} के लिए जांच की गई` : `${m[1]} साठी तपासणी केली`;
  }

  // "Safety status · <name>"
  if ((m = key.match(/^Safety status\s*·\s*(.+)$/i))) {
    return isHi ? `सुरक्षा स्थिति · ${m[1]}` : `सुरक्षा स्थिती · ${m[1]}`;
  }

  // "Open <name>'s Today"
  if ((m = key.match(/^Open (.+?)['’]s Today$/i))) {
    return isHi ? `${m[1]} का आज का शेड्यूल खोलें` : `${m[1]} चे आजचे वेळापत्रक उघडा`;
  }

  // "Last dose status · X of Y taken"
  if ((m = key.match(/^Last dose status\s*·\s*(\d+)\s+of\s+(\d+)\s+taken$/i))) {
    return isHi
      ? `अंतिम खुराक स्थिति · ${m[2]} में से ${m[1]} ली गई`
      : `शेवटच्या डोसची स्थिती · ${m[2]} पैकी ${m[1]} घेतले`;
  }

  // "N readings logged"
  if ((m = key.match(/^(\d+)\s+readings?\s+logged$/i))) {
    return isHi ? `${m[1]} रीडिंग दर्ज की गईं` : `${m[1]} नोंदी जतन केल्या`;
  }

  // "N results for ..."
  if ((m = key.match(/^(\d+)\s+results?\s+for\s+(.+)$/i))) {
    return isHi ? `${m[2]} के लिए ${m[1]} परिणाम` : `${m[2]} साठी ${m[1]} परिणाम`;
  }

  // "Active ingredient: <ingredient>"
  if ((m = key.match(/^Active ingredient:\s*(.+)$/i))) {
    return isHi ? `सक्रिय तत्व: ${m[1]}` : `सक्रिय घटक: ${m[1]}`;
  }

  // "Resolved ingredient: <ingredient>"
  if ((m = key.match(/^Resolved ingredient:\s*(.+)$/i))) {
    return isHi ? `पहचाना गया घटक: ${m[1]}` : `ओळखलेला घटक: ${m[1]}`;
  }

  // "Confirm <medicine>"
  if ((m = key.match(/^Confirm\s+(.+)$/i))) {
    return isHi ? `${m[1]} की पुष्टि करें` : `${m[1]} ची पुष्टी करा`;
  }

  // "Taken at <time>" / "Snoozed at <time>" / "Skipped at <time>"
  if ((m = key.match(/^Taken at\s+(.+)$/i))) {
    return isHi ? `${m[1]} पर लिया गया` : `${m[1]} वाजता घेतले`;
  }
  if ((m = key.match(/^Snoozed at\s+(.+)$/i))) {
    return isHi ? `${m[1]} पर स्थगित किया गया` : `${m[1]} वाजता पुढे ढकलले`;
  }
  if ((m = key.match(/^Skipped at\s+(.+)$/i))) {
    return isHi ? `${m[1]} पर छोड़ा गया` : `${m[1]} वाजता वगळले`;
  }

  // "Details (N)"
  if ((m = key.match(/^Details\s*\((\d+)\)$/i))) {
    return isHi ? `विवरण (${m[1]})` : `तपशील (${m[1]})`;
  }

  // "Pending doctors (N)" / "Reviewed doctors (N)" / "Approved doctors (N)"
  if ((m = key.match(/^Pending doctors\s*\((\d+)\)$/i))) {
    return isHi ? `लंबित डॉक्टर (${m[1]})` : `प्रलंबित डॉक्टर (${m[1]})`;
  }
  if ((m = key.match(/^Reviewed doctors\s*\((\d+)\)$/i))) {
    return isHi ? `समीक्षित डॉक्टर (${m[1]})` : `तपासलेले डॉक्टर (${m[1]})`;
  }
  if ((m = key.match(/^Directory\s*\((\d+)\)$/i))) {
    return isHi ? `निर्देशिका (${m[1]})` : `सूची (${m[1]})`;
  }

  // "Step X of Y · Confirm"
  if ((m = key.match(/^Step\s+(\d+)\s+of\s+(\d+)\s*·\s*Confirm$/i))) {
    return isHi ? `चरण ${m[1]} / ${m[2]} · पुष्टि करें` : `टप्पा ${m[1]} / ${m[2]} · पुष्टी करा`;
  }

  // "within N km"
  if ((m = key.match(/^within\s+(\d+)\s+km$/i))) {
    return isHi ? `${m[1]} किमी के भीतर` : `${m[1]} किमीच्या आत`;
  }

  return null;
}

/**
 * Translate a rendered UI string into Hindi or Marathi using pre-written
 * translation dictionaries and safe pattern rules (keeping medicine names in English).
 */
export function translateUiText(raw: string, lang: UiTargetLang): string {
  const leading = raw.match(/^\s*/)?.[0] ?? '';
  const trailing = raw.match(/\s*$/)?.[0] ?? '';
  const key = normalizeKey(raw);
  if (!key) return raw;

  const dict = getDict(lang);

  // 1. Direct pre-written dictionary lookup
  if (Object.prototype.hasOwnProperty.call(dict, key)) {
    return `${leading}${dict[key]}${trailing}`;
  }

  // 2. Dynamic interpolated pattern match
  const dyn = translateDynamicPattern(key, lang);
  if (dyn) {
    return `${leading}${dyn}${trailing}`;
  }

  // 3. Compound middle-dot phrases (e.g. "2026 · Demo data" or "Age 68 · Patient · Pune")
  if (key.includes(' · ')) {
    const parts = key.split(' · ');
    let changed = false;
    const translatedParts = parts.map((part) => {
      const p = part.trim();
      if (Object.prototype.hasOwnProperty.call(dict, p)) {
        changed = true;
        return dict[p];
      }
      const pd = translateDynamicPattern(p, lang);
      if (pd) {
        changed = true;
        return pd;
      }
      return p;
    });
    if (changed) {
      return `${leading}${translatedParts.join(' · ')}${trailing}`;
    }
  }

  return raw;
}

import type { SupportedLanguage } from '../context/AppSettingsContext';
import type { SafetyCheckResponse, SafetyReason } from '../lib/safetyApi';
import { EN_STRINGS, type AppTranslation } from './en';
import { HI_STRINGS } from './hi';
import { MR_STRINGS } from './mr';
import { INDIC_TRANSLATIONS } from './indic';

export function getTranslation(language: SupportedLanguage): AppTranslation {
  if (language === 'en') return EN_STRINGS;
  if (language === 'hi') return HI_STRINGS;
  if (language === 'mr') return MR_STRINGS;
  return INDIC_TRANSLATIONS[language] ?? EN_STRINGS;
}

export function translateFoodNote(note: string, t: AppTranslation): string {
  return t.today.foodNotes[note] ?? note;
}

export function translateOverallSafetyMessage(
  result: SafetyCheckResponse,
  t: AppTranslation,
): string {
  if (t.langCode === 'en') return result.message;
  if (!result.backendReachable) return t.safety.statusMessageUnreachable;

  if (result.status === 'green') {
    const match = result.message.match(/of\s+(\d+)\s+pair/i);
    const count = match ? Number(match[1]) : 1;
    return t.safety.greenMessage(count);
  }
  if (result.status === 'red') return t.safety.statusMessageRed;
  if (result.status === 'yellow') return t.safety.statusMessageYellow;
  return t.safety.statusMessageGrey;
}

export interface LocalizedReasonCopy {
  title: string;
  what: string;
  why: string;
  whatToDo: string;
}

export function translateSafetyReason(
  reason: SafetyReason,
  backendReachable: boolean,
  t: AppTranslation,
): LocalizedReasonCopy {
  if (t.langCode === 'en') {
    return {
      title: reason.title,
      what: reason.what,
      why: reason.why,
      whatToDo: reason.what_to_do,
    };
  }

  const r = t.safety.reasons;

  if (!backendReachable) {
    return {
      title: r.unreachableTitle,
      what: r.unreachableWhat,
      why: r.unreachableWhy,
      whatToDo: r.unreachableWhatToDo,
    };
  }

  if (reason.type === 'interaction') {
    return {
      title: r.interactionTitle,
      what: r.interactionWhat(reason.medicines),
      why: r.interactionWhy(reason.medicines),
      whatToDo: r.interactionWhatToDo,
    };
  }

  if (reason.type === 'duplicate') {
    const ingMatch = reason.what.match(/contain\s+([^.]+)/i);
    const ingredient = ingMatch ? ingMatch[1].trim() : 'the same ingredient';
    return {
      title: r.duplicateTitle,
      what: r.duplicateWhat(reason.medicines, ingredient),
      why: r.duplicateWhy(ingredient),
      whatToDo: r.duplicateWhatToDo,
    };
  }

  if (reason.type === 'allergy') {
    return {
      title: r.allergyTitle,
      what: r.allergyWhat(reason.medicines),
      why: r.allergyWhy,
      whatToDo: r.allergyWhatToDo,
    };
  }

  if (reason.type === 'unconfirmed') {
    return {
      title: r.unconfirmedTitle,
      what: r.unconfirmedWhat(reason.medicines),
      why: r.unconfirmedWhy,
      whatToDo: r.unconfirmedWhatToDo,
    };
  }

  if (reason.type === 'empty') {
    return {
      title: r.emptyTitle,
      what: r.emptyWhat,
      why: r.emptyWhy,
      whatToDo: r.emptyWhatToDo,
    };
  }

  if (reason.type === 'contraindication' || reason.type === 'food_alcohol') {
    return {
      title: reason.title,
      what: reason.what,
      why: reason.why,
      whatToDo: reason.what_to_do,
    };
  }

  return {
    title: r.unknownTitle,
    what: r.unknownWhat(reason.medicines),
    why: r.unknownWhy,
    whatToDo: r.unknownWhatToDo,
  };
}

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// 1. Import your JSON dictionaries directly
import enTranslation from './locales/en.json';
import hiTranslation from './locales/hi.json';
import bnTranslation from './locales/bn.json';
import mrTranslation from './locales/mr.json';
import guTranslation from './locales/gu.json';
import taTranslation from './locales/ta.json';
import tlTranslation from './locales/tl.json';
import pnTranslation from './locales/pn.json';
import asmTranslation from './locales/asm.json';
import odTranslation from './locales/od.json';
import mlTranslation from './locales/ml.json';
import knTranslation from './locales/kn.json';

// 2. Map them to the engine
const resources = {
  en: { translation: enTranslation },
  hi: { translation: hiTranslation },
  bn: { translation: bnTranslation },
  mr: { translation: mrTranslation },
  gu: { translation: guTranslation },
  ta: { translation: taTranslation },
  tl: { translation: tlTranslation },
  pn: { translation: pnTranslation },
  asm: { translation: asmTranslation },
  od: { translation: odTranslation },
  ml: { translation: mlTranslation },
  kn: { translation: knTranslation }
};

// 3. THE FIX: Safely check if the user previously saved a language
const savedLanguage = typeof window !== 'undefined' ? localStorage.getItem('cfac_language') : 'en';

i18n
  .use(initReactI18next) 
  .init({
    resources,
    lng: savedLanguage || "en", // Starts with saved language, falls back to English
    fallbackLng: "en", 
    interpolation: {
      escapeValue: false 
    }
  });

export default i18n;
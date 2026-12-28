import { setDefaultOptions, type Locale } from 'date-fns';
import { enUS, es, fr } from 'date-fns/locale';
import i18n, { type BackendModule, type ReadCallback, type ResourceKey } from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { supabase } from '@/integrations/supabase/client';

const SUPPORTED_LANGUAGES = ['en', 'es', 'fr'] as const;
type Language = (typeof SUPPORTED_LANGUAGES)[number];

// Loaded at startup. Other files in locales/ (such as docs.json, used only by
// the Documentation page) are loaded when a page first asks for them.
const NAMESPACES = ['common', 'auth', 'dashboard', 'address', 'emergency', 'admin', 'countries', 'car', 'business', 'postal', 'demo', 'registry', 'system'];

// Translation files are downloaded per language, only when that language is
// used (Vite builds each JSON file into its own small file). Previously all
// three languages were part of the main bundle (~1 MB).
const localeLoaders = import.meta.glob<{ default: Record<string, unknown> }>('../locales/*/*.json');

type TranslationFix = {
  namespace: string;
  key: string;
  translation_en: string | null;
  translation_es: string | null;
  translation_fr: string | null;
};

// Fixes saved in the database are applied on top of the bundled files.
let translationFixes: TranslationFix[] = [];

function fixValue(fix: TranslationFix, lng: string) {
  return lng === 'es' ? fix.translation_es : lng === 'fr' ? fix.translation_fr : fix.translation_en;
}

// Write `value` at a dotted key path ("a.b.c"), creating objects as needed.
function setNestedValue(obj: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.split('.');
  let current = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (typeof current[keys[i]] !== 'object' || current[keys[i]] === null) current[keys[i]] = {};
    current = current[keys[i]] as Record<string, unknown>;
  }
  current[keys[keys.length - 1]] = value;
}

function applyFixes(lng: string, ns: string, data: Record<string, unknown>) {
  for (const fix of translationFixes) {
    const value = fixValue(fix, lng);
    if (fix.namespace === ns && value) setNestedValue(data, fix.key, value);
  }
  return data;
}

const localesBackend: BackendModule = {
  type: 'backend',
  init() {},
  read(language: string, namespace: string, callback: ReadCallback) {
    const loader = localeLoaders[`../locales/${language}/${namespace}.json`];
    if (!loader) {
      callback(null, {});
      return;
    }
    loader()
      .then((module) => {
        // Copy so fixes never modify the imported module object itself
        // (JSON copy rather than structuredClone, which iOS 14 lacks)
        const data = JSON.parse(JSON.stringify(module.default));
        callback(null, applyFixes(language, namespace, data) as ResourceKey);
      })
      .catch((error) => callback(error, null));
  },
};

// Load fixes from the database and apply them to languages already loaded.
// Languages loaded later get them through the backend above.
async function loadTranslationFixes() {
  try {
    const { data: fixes, error } = await supabase
      .from('translation_fixes')
      .select('namespace, key, translation_en, translation_es, translation_fr')
      .eq('status', 'applied');

    if (error) {
      console.error('Error loading translation fixes:', error);
      return;
    }
    if (!fixes || fixes.length === 0) return;

    translationFixes = fixes as TranslationFix[];
    for (const lng of SUPPORTED_LANGUAGES) {
      for (const fix of translationFixes) {
        const value = fixValue(fix, lng);
        if (value && i18n.hasResourceBundle(lng, fix.namespace)) {
          i18n.addResource(lng, fix.namespace, fix.key, value);
        }
      }
    }
    // Re-render translated text with the fixes applied
    await i18n.changeLanguage(i18n.resolvedLanguage);
  } catch (error) {
    console.error('Error in loadTranslationFixes:', error);
  }
}

/**
 * Resolves once the detected language (plus the English fallback) is loaded.
 * main.tsx waits for this before the first render, so no raw keys are shown.
 */
export const i18nReady = i18n
  .use(localesBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    supportedLngs: [...SUPPORTED_LANGUAGES] as Language[],
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',

    // Language detection options
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
    },

    interpolation: {
      escapeValue: false, // React already escapes values
    },

    // All namespaces of a language are loaded together
    ns: NAMESPACES,
    defaultNS: 'common',

    // Pluralization
    pluralSeparator: '_',

    // Debug mode (disable in production)
    debug: process.env.NODE_ENV === 'development',

    // Handle missing keys
    saveMissing: process.env.NODE_ENV === 'development',
    missingKeyHandler: (lng, ns, key) => {
      if (process.env.NODE_ENV === 'development') {
        console.warn(`Missing translation key: ${lng}:${ns}:${key}`);
      }
    },
  })
  .catch((error) => {
    console.error('Error initializing translations:', error);
  });

// "5 minutes ago" and written dates (date-fns) follow the app's language
const DATE_LOCALES: Record<string, Locale> = { en: enUS, es, fr };
const followLanguage = () => setDefaultOptions({ locale: DATE_LOCALES[i18n.resolvedLanguage ?? 'en'] ?? enUS });
i18n.on('initialized', followLanguage);
i18n.on('languageChanged', followLanguage);

// Load translation fixes after initial setup
void i18nReady.then(loadTranslationFixes);

export default i18n;

import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ar from './locales/ar.json'
import en from './locales/en.json'

const LANGUAGE_KEY = 'gym-system-language'
const storedLanguage = window.localStorage.getItem(LANGUAGE_KEY)
const initialLanguage = storedLanguage === 'en' ? 'en' : 'ar'

void i18n
  .use(initReactI18next)
  .init({
    resources: {
      ar,
      en,
    },
    lng: initialLanguage,
    fallbackLng: 'ar',
    defaultNS: 'common',
    ns: ['common', 'home', 'auth', 'profile', 'roles', 'members', 'subscriptions'],
    interpolation: {
      escapeValue: false,
    },
  })

function applyLanguage(language: string) {
  const normalizedLanguage = language.startsWith('en') ? 'en' : 'ar'
  document.documentElement.lang = normalizedLanguage
  document.documentElement.dir = normalizedLanguage === 'ar' ? 'rtl' : 'ltr'
  window.localStorage.setItem(LANGUAGE_KEY, normalizedLanguage)
}

applyLanguage(initialLanguage)
i18n.on('languageChanged', applyLanguage)

export default i18n

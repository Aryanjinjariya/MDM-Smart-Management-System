import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import { en, gu, hi } from './locales'

const savedLanguage = localStorage.getItem('mdm_language') || 'en'

i18n.use(initReactI18next).init({
	resources: {
		en: { translation: en },
		gu: { translation: gu },
		hi: { translation: hi }
	},
	lng: savedLanguage,
	fallbackLng: 'en',
	interpolation: {
		escapeValue: false
	}
})

export default i18n

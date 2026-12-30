export const languages = [
  { id: 'en', name: 'English', lang: 'en', locale: 'en-US' },
  { id: 'zh', name: '繁體中文', lang: 'zh-Hant', locale: 'zh-TW' },
  { id: 'ko', name: '한국어', lang: 'ko', locale: 'ko-KR' },
  { id: 'de', name: 'Deutsch', lang: 'de', locale: 'de-DE' },
] as const

export type Language = (typeof languages)[number]
const languageKey = 'mac.lang'

export function preferredLanguage() {
  const saved = localStorage.getItem(languageKey)
  const browser = new Intl.Locale(navigator.language)
  return (
    languages.find(({ id }) => id === saved) ??
    languages.find(
      ({ id }) =>
        id === browser.language &&
        (id !== 'zh' || browser.maximize().script === 'Hant'),
    ) ??
    languages[0]
  )
}

export function saveLanguage(next: Language) {
  localStorage.setItem(languageKey, next.id)
}

export function watchLanguage(change: (next: Language) => void) {
  function onStorage(event: StorageEvent) {
    if (event.storageArea === localStorage && event.key === languageKey)
      change(preferredLanguage())
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}

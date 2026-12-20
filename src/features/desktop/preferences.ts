import { de } from '@/features/desktop/locales/de'
import { en } from '@/features/desktop/locales/en'
import { ko } from '@/features/desktop/locales/ko'
import { zh } from '@/features/desktop/locales/zh'

export const languages = [
  { id: 'en', name: 'English', lang: 'en', locale: 'en-US', strings: en },
  { id: 'zh', name: '繁體中文', lang: 'zh-Hant', locale: 'zh-TW', strings: zh },
  { id: 'ko', name: '한국어', lang: 'ko', locale: 'ko-KR', strings: ko },
  { id: 'de', name: 'Deutsch', lang: 'de', locale: 'de-DE', strings: de },
] as const

type Language = (typeof languages)[number]
const languageKey = 'mac.lang'
const restartKey = 'mac.restart'
const saved = localStorage.getItem(languageKey)
const browser = new Intl.Locale(navigator.language)
export const language =
  languages.find(({ id }) => id === saved) ??
  languages.find(
    ({ id }) =>
      id === browser.language &&
      (id !== 'zh' || browser.maximize().script === 'Hant'),
  ) ??
  languages[0]
export const { strings } = language
document.documentElement.lang = language.lang

export function switchLanguage(next: Language) {
  if (next === language) return
  localStorage.setItem(languageKey, next.id)
  sessionStorage.setItem(restartKey, '1')
  location.reload()
}

export function consumeRestart() {
  const restarting = sessionStorage.getItem(restartKey) === '1'
  sessionStorage.removeItem(restartKey)
  return restarting
}

const skipKey = 'mac.skip'
const wallpaperKey = 'mac.wallpaper'

export function shouldSkipWelcome() {
  return !!localStorage.getItem(skipKey)
}

export function setSkipWelcome(skip: boolean) {
  if (skip) localStorage.setItem(skipKey, '1')
  else localStorage.removeItem(skipKey)
}

export const wallpapers = [
  {
    id: 'coffee',
    name: strings.coffee,
    src: './mac/coffee.svg',
  },
  { id: 'leo', name: strings.leo, src: './mac/leo.svg' },
] as const
export type Wallpaper = (typeof wallpapers)[number]

export function savedWallpaper() {
  const saved = localStorage.getItem(wallpaperKey)
  return wallpapers.find(({ id }) => id === saved) ?? wallpapers[0]
}

export function saveWallpaper(wallpaper: Wallpaper) {
  localStorage.setItem(wallpaperKey, wallpaper.id)
}

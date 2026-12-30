import { desktop } from '@/i18n/resources/desktop'
import {
  type Language,
  preferredLanguage,
  saveLanguage,
} from '@/shared/language'

export { languages } from '@/shared/language'

const restartKey = 'mac.restart'
export const language = preferredLanguage()
export const strings = desktop[language.id]
document.documentElement.lang = language.lang

export function restartDesktop(next: Language) {
  if (next === language) return
  sessionStorage.setItem(restartKey, '1')
  location.reload()
}

export function switchLanguage(next: Language) {
  saveLanguage(next)
  restartDesktop(next)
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

export const chinese =
  (localStorage.getItem('mac.lang') ??
    (/^zh-(TW|HK|MO|Hant)/i.test(navigator.language) ? 'zh' : 'en')) === 'zh'
export const t = (en: string, zh: string) => (chinese ? zh : en)
document.documentElement.lang = t('en', 'zh-Hant')
export function switchLanguage() {
  localStorage.setItem('mac.lang', t('zh', 'en'))
  location.reload()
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
    name: t('Coffee Break', '窗邊咖啡'),
    src: './mac/coffee.svg',
  },
  { id: 'leo', name: t('Lazy Leo', '雷歐午睡中'), src: './mac/leo.svg' },
] as const
export type Wallpaper = (typeof wallpapers)[number]

export function savedWallpaper() {
  const saved = localStorage.getItem(wallpaperKey)
  return wallpapers.find(({ id }) => id === saved) ?? wallpapers[0]
}

export function saveWallpaper(wallpaper: Wallpaper) {
  localStorage.setItem(wallpaperKey, wallpaper.id)
}

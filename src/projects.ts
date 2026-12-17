export const chinese =
  (localStorage.getItem('mac.lang') ??
    (/^zh-(TW|HK|MO|Hant)/i.test(navigator.language) ? 'zh' : 'en')) === 'zh'
export const t = (en: string, zh: string) => (chinese ? zh : en)
document.documentElement.lang = t('en', 'zh-Hant')
export const projects = [
  {
    id: 'kit',
    name: 'Notion Kit',
    type: t('Development', '開發'),
    summary: t(
      'Notion-inspired components for web apps.',
      '為網頁應用打造的 Notion 風格元件。',
    ),
  },
  {
    id: 'films',
    name: 'Parkour Videos',
    type: t('Film', '影片'),
    summary: t(
      'Short films from my parkour sessions and travels.',
      '用短片記錄跑酷練習與旅途中的街景。',
    ),
  },
]

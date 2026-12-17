import { t } from './preferences'

export const apps = [
  { id: 'projects', name: t('Projects', '專案'), icon: './mac/Finder.png' },
  { id: 'browser', name: t('Browser', '瀏覽器'), icon: './mac/Safari.png' },
  { id: 'notes', name: t('Notes', '備忘錄'), icon: './mac/Notes.png' },
  { id: 'play', name: t('Playground', '實驗室'), icon: './mac/Playground.svg' },
  { id: 'tv', name: 'TV', icon: './mac/TV.svg' },
  {
    id: 'mines',
    name: t('Minesweeper', '踩地雷'),
    icon: './mac/Minesweeper.svg',
  },
  {
    id: 'settings',
    name: t('System Settings', '系統設定'),
    icon: './mac/Settings.svg',
  },
  { id: 'launch', name: 'Launchpad', icon: './mac/Apps.png' },
  { id: 'welcome', name: t('Welcome', '歡迎'), icon: './mac/Tips.png' },
] as const
export type AppId = (typeof apps)[number]['id']
export type WindowId = Exclude<AppId, 'launch'>
export type OpenApp = (id: AppId) => void

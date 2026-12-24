import { strings } from '@/features/desktop/preferences'

export const apps = [
  { id: 'projects', name: strings.projects, icon: './mac/Finder.png' },
  { id: 'browser', name: strings.browser, icon: './mac/Safari.png' },
  { id: 'notes', name: strings.notes, icon: './mac/Notes.png' },
  { id: 'play', name: strings.playground, icon: './mac/Playground.svg' },
  { id: 'monitor', name: strings.fieldMonitor, icon: './mac/Radar.svg' },
  { id: 'calendar', name: strings.calendar, icon: './mac/Calendar.svg' },
  { id: 'maps', name: strings.maps, icon: './mac/Maps.svg' },
  { id: 'tv', name: 'TV', icon: './mac/TV.svg' },
  {
    id: 'mines',
    name: strings.mines,
    icon: './mac/Minesweeper.svg',
  },
  {
    id: 'settings',
    name: strings.settings,
    icon: './mac/Settings.svg',
  },
  { id: 'launch', name: 'Launchpad', icon: './mac/Apps.png' },
  { id: 'welcome', name: strings.welcome, icon: './mac/Tips.png' },
] as const
export type AppId = (typeof apps)[number]['id']
export type WindowId = Exclude<AppId, 'launch'>
export type OpenApp = (id: AppId) => void

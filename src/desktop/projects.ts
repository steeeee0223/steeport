import notion from 'simple-icons/icons/notion.svg'

import { t } from './preferences'

export const github = 'https://github.com/steeeee0223'
export const filmType = t('Film', '影片')
const developmentType = t('Development', '開發')

export const projects = [
  {
    id: 'kit',
    cover: notion,
    name: 'Notion Kit',
    type: developmentType,
    summary: t(
      'Notion-inspired components for web apps.',
      '為網頁應用打造的 Notion 風格元件。',
    ),
  },
  {
    id: 'steeport',
    cover: './mac/steeport.svg',
    name: 'Steeport',
    type: developmentType,
    summary: t(
      'Sketches and snapshots from building the café.',
      '從平面草圖到店貓雷歐，咖啡廳的開發剪影。',
    ),
  },
  {
    id: 'films',
    cover: './films/parkour-cover.svg',
    name: 'Parkour Videos',
    type: filmType,
    summary: t(
      'Short films from my parkour sessions and travels.',
      '用短片記錄跑酷練習與旅途中的街景。',
    ),
  },
]

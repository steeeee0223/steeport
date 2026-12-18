import notion from 'simple-icons/icons/notion.svg'

import { strings } from './preferences'

export const github = 'https://github.com/steeeee0223'

export const projects = [
  {
    id: 'kit',
    cover: notion,
    name: 'Notion Kit',
    type: strings.development,
    summary: strings.kitSummary,
  },
  {
    id: 'steeport',
    cover: './mac/steeport.svg',
    name: 'Steeport',
    type: strings.development,
    summary: strings.steeportSummary,
  },
  {
    id: 'films',
    cover: './films/parkour-cover.svg',
    name: 'Parkour Videos',
    type: strings.film,
    summary: strings.filmSummary,
  },
]

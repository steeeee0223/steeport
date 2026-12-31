import notion from 'simple-icons/icons/notion.svg'

import { strings } from '@/features/desktop/preferences'

export const github = 'https://github.com/steeeee0223'

export const tvFilms = [
  {
    file: 'making-notion-kit',
    name: 'Making Notion Kit',
    duration: '0:53',
    description: strings.filmDescription,
  },
  {
    file: 'tron-future',
    name: 'Working at Tron Future',
    duration: '1:06',
    description: strings.tronDescription,
  },
  {
    file: 'lionic',
    name: 'Working at Lionic',
    duration: '0:47',
    description: strings.lionicDescription,
  },
]

export const films = [
  {
    file: 'tokyo-2026',
    name: 'Tokyo 2026',
    duration: '1:41',
    description: strings.tokyo + ' · ' + strings.japan,
    place: strings.tokyo,
    region: strings.japan,
    city: strings.tokyo,
    location: { lat: 35.68, lng: 139.68 },
    zoom: 10,
  },
  {
    file: 'film-0523',
    name: '0523',
    duration: '1:46',
    description: strings.campus + ' · ' + strings.hsinchuTaiwan,
    place: strings.campus,
    region: strings.hsinchuTaiwan,
    city: strings.hsinchu,
    location: { lat: 24.786706, lng: 120.998294 },
    zoom: 14,
  },
]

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

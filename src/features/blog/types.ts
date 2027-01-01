export interface Chapter {
  id: string
  title?: string
  date?: string
  html: string
  text: string
}

export interface ArticleContent<T extends Chapter = Chapter> {
  title: string
  label: string
  language: string
  url: string
  chapters: T[]
}

export type Itineraries = Record<
  string,
  ArticleContent<Chapter & { date: string }>
>
export type Gallery = {
  date: string
  src: string
  url: string
  labels: Record<'en' | 'zh' | 'ko' | 'de', { title: string; caption: string }>
}[]

export type Books = Partial<
  Record<import('@/features/cafe/props').Book, ArticleContent>
>
export type Outline = { id: string; level: number; label: string }[]
export type City = readonly [string, number, number]
export interface Item {
  title: string
  href: string
  city: City
  language: string
  cover?: string
  tags: string[]
  detail: string
}
export interface Group {
  category: string
  gallery: boolean
  items: Item[]
}
export interface Catalog {
  groups: Group[]
  home: City
}

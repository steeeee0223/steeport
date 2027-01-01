import { JSON_SCHEMA, load } from 'js-yaml'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { City, Gallery } from '@/features/blog/types'
import type { Book } from '@/features/cafe/props'

type Metadata = Record<string, unknown>
type Label = Gallery[number]['labels']['en']
export const root = fileURLToPath(
  new URL('../../content/blog/', import.meta.url),
)
export const placements = new Map<string, Book | null>([
  ['window', 'notebook'],
  ['shelf', 'shelf'],
  ['journal', 'journal'],
  ['itinerary', null],
  ['web', null],
  ['draft', null],
])
export const cities = {
  hsinchu: ['Hsinchu City, Taiwan', 120.9686, 24.8138],
  kyoto: ['Kyoto, Japan', 135.7681, 35.0116],
  tokyo: ['Tokyo, Japan', 139.6917, 35.6895],
  vienna: ['Vienna, Austria', 16.3738, 48.2082],
  barcelona: ['Barcelona, Spain', 2.1734, 41.3851],
} satisfies Record<string, City>

export function readMarkdown(file: string): { meta: Metadata; body: string } {
  const source = readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n')
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source)
  if (!match) return { meta: {}, body: source.trim() }
  try {
    const meta = load(match[1]!, { schema: JSON_SCHEMA })
    if (!meta || typeof meta !== 'object' || Array.isArray(meta))
      throw new Error('Expected a YAML mapping')
    return {
      meta: meta as Metadata,
      body: source.slice(match[0].length).trim(),
    }
  } catch (error) {
    throw new Error(
      `${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    )
  }
}

export function hasGalleryLabel(label: unknown): label is Label & Metadata {
  return (
    !!label &&
    typeof label === 'object' &&
    'title' in label &&
    'caption' in label &&
    typeof label.title === 'string' &&
    typeof label.caption === 'string'
  )
}

export function galleryLabels(
  file: string,
  feature: Label & Metadata,
  zh: Label,
) {
  const en = { title: feature.title, caption: feature.caption }
  const { ko = en, de = en } = feature
  if (!hasGalleryLabel(ko) || !hasGalleryLabel(de))
    throw new Error(`${file}: gallery translations need a title and caption`)
  return { en, zh, ko, de }
}

export function articleMetadata(index: string, meta: Metadata) {
  const { title, language = 'zh-Hant', placement = 'web', label = title } = meta
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    typeof label !== 'string' ||
    !label.trim() ||
    typeof language !== 'string' ||
    !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(language) ||
    typeof placement !== 'string' ||
    !placements.has(placement)
  )
    throw new Error(`${index}: check title, label, language and placement`)
  return { title, language, placement, label }
}

export function listingMetadata(
  index: string,
  meta: Metadata,
  placement: string,
) {
  const {
    category = 'Journal',
    view = 'list',
    city = 'hsinchu',
    link,
    tags = [],
    video,
    cover = typeof video === 'string' ? '/films/' + video + '.jpg' : undefined,
  } = meta
  if (
    typeof category !== 'string' ||
    !category.trim() ||
    (view !== 'list' && view !== 'gallery') ||
    typeof city !== 'string' ||
    !Object.hasOwn(cities, city)
  )
    throw new Error(index + ': invalid category, view or city')
  if (
    video !== undefined &&
    (typeof video !== 'string' ||
      !/^[a-z0-9-]+$/.test(video) ||
      !statSync(join('public/films', video + '.mp4'), {
        throwIfNoEntry: false,
      })?.isFile())
  )
    throw new Error(index + ': invalid video')
  if (
    cover !== undefined &&
    (typeof cover !== 'string' || !/^\/(?!\/)/.test(cover))
  )
    throw new Error(index + ': invalid cover')
  if (
    !Array.isArray(tags) ||
    tags.some((tag) => typeof tag !== 'string' || !tag.trim())
  )
    throw new Error(index + ': invalid tags')
  if (link !== undefined) {
    if (
      typeof link !== 'string' ||
      !/^(https:\/\/|\/(?![\/\\]))/.test(link) ||
      placement !== 'web'
    )
      throw new Error(index + ': invalid web link')
  }
  return {
    category,
    view,
    city: city as keyof typeof cities,
    link,
    tags: tags as string[],
    video,
    cover,
  }
}

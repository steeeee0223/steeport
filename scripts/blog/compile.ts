import { readdirSync } from 'node:fs'
import { join } from 'node:path'

import type {
  ArticleContent,
  Books,
  Chapter,
  Gallery,
  Itineraries,
  Outline,
} from '@/features/blog/types'

import { type ArticleEnv, markdown } from '#scripts/blog/markdown.ts'
import {
  articleMetadata,
  galleryLabels,
  hasGalleryLabel,
  listingMetadata,
  placements,
  readMarkdown,
  root,
} from '#scripts/blog/metadata.ts'
import { renderPart } from '#scripts/blog/outline.ts'

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

type Section = Chapter & { headings: Outline }
type Listing = Omit<ReturnType<typeof listingMetadata>, 'link'> & {
  date: string
  title: string
  language: string
}
export type Page = Listing &
  ArticleContent<Section> & {
    noindex: boolean
    intro: string
    headings: Outline
    link?: undefined
  }
export type Entry = Page | (Listing & { link: string })
function compileChapters(
  slug: string,
  images: ArticleEnv['images'],
  gallery: Gallery,
): Section[] {
  return readdirSync(join(root, slug), { withFileTypes: true })
    .filter(
      (file) =>
        file.isFile() && file.name !== 'index.md' && file.name.endsWith('.md'),
    )
    .map((file) => file.name)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map((name) => {
      const file = `${slug}/${name}`
      const id = name.slice(0, -3)
      const {
        meta: { title, date, gallery: feature },
        body,
      } = readMarkdown(file)
      if (
        !slugPattern.test(id) ||
        !body ||
        (title !== undefined && (typeof title !== 'string' || !title.trim())) ||
        (date !== undefined &&
          (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)))
      )
        throw new Error(
          `${file}: use a slug filename, a chapter body, and an optional title and YYYY-MM-DD date`,
        )
      const env: ArticleEnv = { file, slug, images }
      const part = renderPart(markdown, body, env, id)
      if (feature) {
        const { figure } = env
        if (!title || !date || !figure?.caption || !hasGalleryLabel(feature))
          throw new Error(
            `${file}: gallery entries need a title, date, captioned figure and English title and caption`,
          )
        gallery.push({
          src: figure.src,
          labels: galleryLabels(file, feature, {
            title,
            caption: figure.caption,
          }),
          date,
          url: `/blog/${slug}/#${id}`,
        })
      }
      return { id, title, date, ...part, text: body }
    })
}

export function compileBlog() {
  const catalog: Books = {}
  const itineraries: Itineraries = {}
  const gallery: Gallery = []
  const articles: Entry[] = []
  const images: ArticleEnv['images'] = new Map()
  for (const entry of readdirSync(root, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    if (!entry.isDirectory()) continue
    const slug = entry.name
    if (!slugPattern.test(slug))
      throw new Error(`Invalid article folder: ${slug}`)
    const index = `${slug}/index.md`
    const { meta, body } = readMarkdown(index)
    const { title, language, placement, label } = articleMetadata(index, meta)
    if (placement === 'draft') continue
    const slot = placements.get(placement)
    if (slot && catalog[slot])
      throw new Error(
        `${index}: ${placement} already holds ${catalog[slot].title}`,
      )
    const chapters = compileChapters(slug, images, gallery)
    const { category, view, city, link, tags, video, cover } = listingMetadata(
      index,
      meta,
      placement,
    )
    const latest = chapters
      .map((c) => c.date)
      .filter(Boolean)
      .sort()
      .at(-1)
    const date = placement === 'itinerary' ? latest : (meta.date ?? latest)
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date))
      throw new Error(index + ': expected a YYYY-MM-DD listing date')
    if (link !== undefined) {
      articles.push({
        date,
        title,
        language,
        category,
        view,
        city,
        link,
        video,
        cover,
        tags,
      })
      continue
    }
    const singlePage = slot && !chapters.length
    if (singlePage && body)
      chapters.push({
        id: 'intro',
        ...renderPart(markdown, body, { file: index, slug, images }, 'intro'),
        text: body,
      })
    if (!chapters.length && (slot || (!body && !video)))
      throw new Error(`${index}: add at least one chapter Markdown file`)
    const intro = renderPart(markdown, singlePage ? '' : body, {
      file: index,
      slug,
      images,
    })
    const article = {
      date,
      noindex: meta.noindex === true,
      category,
      tags,
      view,
      city,
      cover,
      video,
      title,
      label,
      language,
      url: `/blog/${slug}/`,
      intro: intro.html,
      headings: intro.headings,
      chapters,
    }
    if (placement === 'itinerary') {
      const routes = chapters.filter(({ id }) => id.endsWith('-route'))
      if (
        !routes.length ||
        !routes.every(
          (route): route is Section & { date: string } => !!route.date,
        )
      )
        throw new Error(`${index}: each itinerary needs dated routes`)
      const itinerary = {
        ...article,
        title: title + ' ｜ 每日行程',
        chapters: routes,
      }
      itineraries[slug] = itinerary
      articles.push(itinerary)
    } else articles.push(article)
    if (slot) catalog[slot] = article
  }
  return { catalog, articles, images, gallery, itineraries }
}

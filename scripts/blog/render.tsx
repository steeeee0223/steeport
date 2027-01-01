import { Article } from '#blog/article'
import { Home } from '#blog/home'
import blog from '#i18n/en/blog.json' with { type: 'json' }
import desktop from '#i18n/en/desktop.json' with { type: 'json' }
import { renderToString } from 'react-dom/server'

import type { Catalog } from '@/features/blog/types'

import type { Entry, Page } from '#scripts/blog/compile.ts'
import { cities } from '#scripts/blog/metadata.ts'
import { articleOutline } from '#scripts/blog/outline.ts'

function articlePage(article: Page) {
  const toc = articleOutline(article)
  const title = renderToString(<>{article.title}</>)
  return `<!doctype html>
<html lang="${article.language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${article.noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
  <meta name="theme-color"  content="#101216">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/src/features/blog/reading.css">
  <script type="module" src="/src/features/blog/reading.tsx"></script>
  <title>${title} · Steeport</title>
</head>
<body class="bg-[#101216] font-mono text-slate-100 antialiased scheme-dark">
${renderToString(<Article article={article} toc={toc} city={cities[article.city][0]} />)}
</body>
</html>`
}

export function articlePages(articles: Entry[]) {
  return new Map(
    articles
      .filter((article) => article.link === undefined)
      .map((article) => [article.url, articlePage(article)]),
  )
}

export function renderHome(html: string, articles: Entry[]) {
  const catalog = sections(articles)
  const { projects, travel } = desktop
  return html
    .replace(/\s*<!-- blog -->\s*/, () =>
      renderToString(
        <Home catalog={catalog} labels={{ ...blog, projects, travel }} />,
      ),
    )
    .replace('<!-- catalog -->', () =>
      JSON.stringify(catalog).replaceAll('<', '\\u003c'),
    )
}
function sections(articles: Entry[]): Catalog {
  const groups = Map.groupBy(articles, (article) => article.category)
  const order = ['Videos', 'Projects', 'Travel', 'Journal', 'Devlog']
  const rank = (category: string) => {
    const i = order.indexOf(category)
    return i < 0 ? order.length : i
  }
  const result = []
  for (const [category, items] of [...groups].sort(
    ([a], [b]) => rank(a) - rank(b),
  )) {
    const gallery = items[0]!.view === 'gallery'

    const cards = items.map((item) => {
      if (item.view !== items[0]!.view)
        throw new Error('Inconsistent view for ' + category)
      const { title, link, city, language, cover, tags } = item

      return {
        title,
        href: 'url' in item ? item.url : item.link,
        city: cities[city],
        language,
        cover,
        tags,
        detail:
          link !== undefined
            ? link === '/'
              ? 'steeport'
              : 'github.com'
            : (item.chapters.find((chapter) => chapter.date)?.date ??
              cities[city][0].split(',')[0]!),
      }
    })
    result.push({ category, gallery, items: cards })
  }
  return { home: cities.hsinchu, groups: result }
}

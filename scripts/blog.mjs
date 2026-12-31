import { JSON_SCHEMA, load } from 'js-yaml'
import MarkdownIt from 'markdown-it'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { articleOutline, renderPart } from '#scripts/article-outline.mjs'

const root = fileURLToPath(new URL('../content/blog/', import.meta.url))
const markdown = new MarkdownIt()
const escape = markdown.utils.escapeHtml
const placements = new Map([
  ['window', 'notebook'],
  ['shelf', 'shelf'],
  ['journal', 'journal'],
  ['itinerary', null],
  ['web', null],
  ['draft', null],
])
const imageTypes = new Map([
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['png', 'image/png'],
  ['webp', 'image/webp'],
  ['avif', 'image/avif'],
  ['gif', 'image/gif'],
])

function readMarkdown(file) {
  const source = readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n')
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source)
  if (!match) return { meta: {}, body: source.trim() }
  try {
    const meta = load(match[1], { schema: JSON_SCHEMA })
    if (!meta || typeof meta !== 'object' || Array.isArray(meta))
      throw new Error('Expected a YAML mapping')
    return { meta, body: source.slice(match[0].length).trim() }
  } catch (error) {
    throw new Error(`${file}: ${error.message}`)
  }
}

const fence = markdown.renderer.rules.fence
markdown.renderer.rules.fence = (tokens, index, ...args) => {
  const token = tokens[index]
  if (token.info.trim() !== 'model') return fence(tokens, index, ...args)
  if (token.content.trim() !== 'leo')
    throw new Error('Unknown model: ' + token.content)
  const button =
    'shrink-0 cursor-pointer rounded border border-white/15 px-2 py-1 text-xs text-slate-300 hover:bg-white/5 aria-pressed:border-blue-400/50 aria-pressed:bg-blue-500/15 aria-pressed:text-blue-200'
  return `<div data-model-viewer>
    <div class="leo-poses flex flex-wrap gap-2" role="group" aria-label="雷歐的姿勢" hidden>
      <button class="${button}" data-pose="Standing" aria-pressed="true">站立</button>
      <button class="${button}" data-pose="Walking" aria-pressed="false">走路</button>
      <button class="${button}" data-pose="Stretching" aria-pressed="false">伸懶腰</button>
      <button class="${button} ml-auto" data-play aria-pressed="false">播放動作</button>
    </div>
    <div class="relative mt-3 h-[clamp(17rem,54vw,30rem)] overflow-hidden rounded border border-white/10 bg-[#181c24]" data-model="models/leo.glbz" data-leo data-background="#181c24" data-label="雷歐的 3D 模型" data-fallback="目前無法顯示 3D 預覽。可下載 Blender 檔查看模型。">
      <img class="absolute inset-0 size-full object-contain" src="/blog/leo/images/leo-model.webp" alt="雷歐站姿模型的斜前方渲染" width="560" height="560">
      <div data-model-status role="status" class="absolute inset-x-0 bottom-0 bg-slate-900/95 px-3 text-sm" hidden>載入雷歐的 3D 模型…</div>
      <noscript>啟用 JavaScript 後可操作 3D 模型。</noscript>
    </div>
    <div class="model-controls flex items-center justify-between gap-2 text-xs text-slate-400" hidden>
      <p id="model-help">拖曳旋轉，滾輪或雙指縮放。鍵盤可用方向鍵和 +／−。</p>
      <button class="${button}">重設視角</button>
    </div>
  </div>`
}

markdown.core.ruler.after('inline', 'article_figures', ({ tokens, env }) => {
  for (const [index, token] of tokens.entries()) {
    const children = token.children ?? []
    for (const image of children) {
      if (
        image.type === 'link_open' &&
        image.attrGet('href') === '/models/leo.blend'
      )
        image.attrSet('download', '')
      if (image.type !== 'image') continue
      const source = image.attrGet('src')
      if (
        source.startsWith('https://') ||
        /^\/(?:models\/[\w-]+|blog\/[\w-]+\/images)\/[\w-]+\.(?:webp|png|jpg)$/.test(
          source,
        )
      )
        continue
      const match = /^images\/([\w.-]+\.([a-z]+))$/i.exec(source)
      if (!match || !imageTypes.has(match[2].toLowerCase()))
        throw new Error(
          `${env.file}: use a raster image in images/ or an HTTPS URL`,
        )
      const path = join(root, env.slug, source)
      if (!statSync(path, { throwIfNoEntry: false })?.isFile())
        throw new Error(`${env.file}: missing ${source}`)
      const url = `/blog/${env.slug}/${source}`
      env.images.set(url, {
        path,
        type: imageTypes.get(match[2].toLowerCase()),
      })
      image.attrSet('src', url)
    }
    const pair = children.filter(
      (child) => child.type !== 'text' || child.content.trim(),
    )
    if (
      pair.length === 2 &&
      pair.every((child) => child.type === 'image' && child.attrGet('title')) &&
      tokens[index - 1]?.type === 'paragraph_open'
    ) {
      const open = tokens[index - 1]
      open.tag = tokens[index + 1].tag = 'div'
      open.attrSet('class', 'my-5 grid grid-cols-2 gap-3')
      token.children = pair.map((child) => {
        const figure = new child.constructor('html_inline', '', 0)
        figure.content = `<figure class="my-0!"><img loading="lazy" class="aspect-square object-contain" src="${escape(child.attrGet('src'))}" alt="${escape(child.content)}"><figcaption>${escape(child.attrGet('title'))}</figcaption></figure>`
        return figure
      })
      continue
    }
    const image = children.length === 1 && children[0]
    const open = tokens[index - 1]
    const close = tokens[index + 1]
    if (
      image?.type !== 'image' ||
      open?.type !== 'paragraph_open' ||
      close?.type !== 'paragraph_close'
    )
      continue
    const caption = image.attrGet('title')
    env.figure ??= { src: image.attrGet('src'), caption }
    open.tag = close.tag = 'figure'
    open.hidden = close.hidden = false
    if (caption) {
      image.attrs = image.attrs.filter(([name]) => name !== 'title')
      const captionToken = new image.constructor('html_inline', '', 0)
      captionToken.content = `<figcaption>${escape(caption)}</figcaption>`
      children.push(captionToken)
    }
  }
})

function hasGalleryLabel(label) {
  return typeof label?.title === 'string' && typeof label.caption === 'string'
}

function galleryLabels(file, feature, zh) {
  const en = { title: feature.title, caption: feature.caption }
  const { ko = en, de = en } = feature
  if (!hasGalleryLabel(ko) || !hasGalleryLabel(de))
    throw new Error(`${file}: gallery translations need a title and caption`)
  return { en, zh, ko, de }
}

function articleMetadata(index, meta) {
  const { title, language = 'zh-Hant', placement = 'web', label = title } = meta
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    typeof label !== 'string' ||
    !label.trim() ||
    typeof language !== 'string' ||
    !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(language) ||
    !placements.has(placement)
  )
    throw new Error(`${index}: check title, label, language and placement`)
  return { title, language, placement, label }
}

function compileChapters(slug, images, gallery) {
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
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ||
        !body ||
        (title !== undefined && (typeof title !== 'string' || !title.trim())) ||
        (date !== undefined &&
          (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)))
      )
        throw new Error(
          `${file}: use a slug filename, a chapter body, and an optional title and YYYY-MM-DD date`,
        )
      const env = { file, slug, images }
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

function listingMetadata(index, meta, placement) {
  const {
    category = 'Journal',
    view = 'list',
    city = 'hsinchu',
    link,
    tags = [],
    video,
    cover = video && '/films/' + video + '.jpg',
  } = meta
  if (
    typeof category !== 'string' ||
    !category.trim() ||
    !['list', 'gallery'].includes(view) ||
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
  return { category, view, city, link, tags, video, cover }
}

function compileBlog() {
  const catalog = {}
  const itineraries = {}
  const gallery = []
  const articles = []
  const images = new Map()
  for (const entry of readdirSync(root, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    if (!entry.isDirectory()) continue
    const slug = entry.name
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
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
    if (link !== undefined) {
      articles.push({
        title,
        language,
        category,
        view,
        city,
        link,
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
      if (!routes.length || routes.some(({ date }) => !date))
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

const brand = `<img src="/favicon.svg" alt="" width="22" height="22" class="shrink-0">
<a class="font-semibold hover:text-cyan-300" href="/">Steeport</a>
<span aria-hidden="true" class="text-slate-600">/</span>`

function articlePage(article) {
  const toc = articleOutline(article)
  const indents = ['pl-5', 'pl-8', 'pl-11', 'pl-14', 'pl-16']
  const chapters = article.chapters
    .map(({ id, title, date, html }, i) => {
      const number = String(i + 1).padStart(2, '0')
      return `<section id="${id}" class="scroll-mt-28 border-t border-white/10 py-8 lg:scroll-mt-20">
      <div class="mb-3 flex items-center gap-3 text-xs text-slate-400">
        <span class="text-blue-300">§ ${number}</span>
        ${date ? `<time datetime="${date}">${date}</time>` : ''}
      </div>
      ${title ? `<h2 class="mb-5 text-xl font-semibold text-balance text-slate-100 sm:text-2xl">${escape(title)}</h2>` : ''}
      ${html}
    </section>`
    })
    .join('')
  const title = escape(article.title)
  const navigation = toc.length
    ? `<aside class="lg:sticky top-12 z-10 self-start border-b border-white/10 bg-[#12151b] lg:top-16 lg:col-start-2 lg:row-start-1 lg:border-b-0 lg:bg-transparent">
    <details open class="group">
      <summary class="flex cursor-pointer items-center justify-between px-5 py-3 text-xs font-semibold tracking-wide text-slate-300 lg:pointer-events-none lg:px-6">
        <span id="toc-title">On this page</span><span aria-hidden="true" class="text-blue-300 group-open:rotate-180 lg:hidden">⌄</span>
      </summary>
      <nav aria-labelledby="toc-title" class="max-h-[45dvh] overflow-y-auto overscroll-contain pb-3 lg:max-h-[calc(100dvh-8rem)]">
      ${toc.map(({ id, label, level }) => `<a href="#${id}" class="block border-l-2 border-transparent py-2 pr-4 text-xs leading-5 text-slate-400 hover:bg-white/5 hover:text-slate-100 aria-[current=location]:border-blue-400 aria-[current=location]:bg-blue-500/10 aria-[current=location]:text-blue-200 ${indents[level - 2]}">${escape(label)}</a>`).join('')}
      </nav>
    </details>
  </aside>`
    : ''
  return `<!doctype html>
<html lang="${article.language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${article.noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
  <meta name="theme-color"  content="#101216">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/src/features/blog/reading.css">
  <script type="module" src="/src/features/blog/reading.ts"></script>
  <title>${title} · Steeport</title>
</head>
<body class="bg-[#101216] font-mono text-slate-100 antialiased scheme-dark">
<header class="sticky top-0 z-20 border-b border-white/10 bg-[#101216]">
  <div class="mx-auto flex h-12 max-w-6xl items-center gap-3 border-x border-white/10 px-5 text-sm">
    ${brand}<a href="/blog/" class="text-slate-300 hover:text-cyan-300">Blog</a>
    <span aria-hidden="true" class="text-slate-600">/</span><span class="truncate text-xs text-slate-400">${title}</span>
  </div>
</header>
<main class="mx-auto min-h-[calc(100dvh-3rem)] border-x border-white/10 ${navigation ? 'max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_17rem]' : 'max-w-4xl'}">
  ${navigation}
  <article lang="${article.language}" class="min-w-0 bg-[#101216] ${navigation ? 'lg:col-start-1 lg:row-start-1 lg:border-r lg:border-white/10' : ''}">
    <header class="border-b border-white/10 bg-[linear-gradient(#94a3b80a_1px,transparent_1px),linear-gradient(90deg,#94a3b80a_1px,transparent_1px)] bg-size-[24px_24px] px-5 py-10 sm:px-12 sm:py-14">
      <div class="mb-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
        <span class="rounded-sm border border-teal-300/10 bg-teal-300/5 px-2 py-1 text-teal-200">${escape(article.category)}</span>
        ${escape(cities[article.city][0])}
      </div>
      <h1 class="text-3xl leading-tight font-semibold text-balance sm:text-4xl">${title}</h1>
    </header>
    <div class="markdown px-5 pb-20 text-[15px] leading-8 wrap-anywhere text-slate-300 sm:px-12 sm:text-base">
      ${article.video ? `<video class="mt-8 aspect-video w-full rounded border border-white/10 bg-black" controls playsinline preload="none" poster="/films/${article.video}.jpg" src="/films/${article.video}.mp4"></video>` : ''}
      ${article.intro ? `<div class="py-4">${article.intro}</div>` : ''}
      ${chapters}
    </div>
  </article>
</main>
</body>
</html>`
}

const id = 'virtual:blog'
const resolved = '\0' + id

export function blogPlugin() {
  let compiled
  return {
    name: 'steeport-blog',
    buildStart() {
      compiled = undefined
    },
    resolveId(source) {
      if (source === id) return resolved
    },
    load(source) {
      if (source !== resolved) return
      compiled ??= compileBlog()
      return `export const itineraries = ${JSON.stringify(compiled.itineraries)}; export const gallery = ${JSON.stringify(compiled.gallery)}; export default ${JSON.stringify(compiled.catalog)}`
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (!ctx.filename.endsWith('/blog/index.html')) return html
        compiled ??= compileBlog()
        return html
          .replace('<!-- brand -->', brand)
          .replace('data-home-city', locationAttributes('hsinchu'))
          .replace('<!-- articles -->', () => sections(compiled.articles))
      },
    },
    configureServer(server) {
      server.watcher.add(root)
      function reload(file) {
        if (!file.startsWith(root)) return
        compiled = undefined
        const module = server.moduleGraph.getModuleById(resolved)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', reload).on('change', reload).on('unlink', reload)
      server.middlewares.use((request, response, next) => {
        const url = request.url?.split('?')[0]
        if (
          url === '/blog/' ||
          url === '/blog/index.html' ||
          !url ||
          !/^\/blog\//.test(url)
        )
          return next()
        compiled ??= compileBlog()
        const image = compiled.images.get(url)
        if (image) {
          response.setHeader('Content-Type', image.type)
          response.end(readFileSync(image.path))
          return
        }
        compiled.pages ??= articlePages(compiled.articles)
        const page = compiled.pages.get(url.endsWith('/') ? url : url + '/')
        if (!page) {
          response.statusCode = 404
          response.end('Article not found')
          return
        }
        response.setHeader('Content-Type', 'text/html; charset=utf-8')
        response.end(page)
      })
    },
    generateBundle(_, bundle) {
      const css = Object.values(bundle).find(
        (asset) =>
          asset.type === 'asset' && asset.names.includes('reading.css'),
      )
      const reader = Object.values(bundle).find(
        (asset) =>
          asset.type === 'chunk' &&
          asset.facadeModuleId?.endsWith('/src/features/blog/reading.ts'),
      )
      if (!css || !reader) throw new Error('Missing Blog reader assets')
      compiled ??= compileBlog()
      for (const [url, page] of articlePages(compiled.articles))
        this.emitFile({
          type: 'asset',
          fileName: url.slice(1) + 'index.html',
          source: page
            .replace('/src/features/blog/reading.css', '/' + css.fileName)
            .replace('/src/features/blog/reading.ts', '/' + reader.fileName),
        })
      for (const [url, image] of compiled.images)
        this.emitFile({
          type: 'asset',
          fileName: url.slice(1),
          source: readFileSync(image.path),
        })
    },
  }
}

function articlePages(articles) {
  return new Map(
    articles
      .filter((article) => !article.link)
      .map((article) => [article.url, articlePage(article)]),
  )
}

const cities = {
  hsinchu: ['Hsinchu City, Taiwan', 120.9686, 24.8138],
  kyoto: ['Kyoto, Japan', 135.7681, 35.0116],
  tokyo: ['Tokyo, Japan', 139.6917, 35.6895],
  vienna: ['Vienna, Austria', 16.3738, 48.2082],
  barcelona: ['Barcelona, Spain', 2.1734, 41.3851],
}

function locationAttributes(city) {
  const [name, lng, lat] = cities[city]
  return `data-lng="${lng}" data-lat="${lat}" data-city="${escape(name)}"`
}

function sections(articles) {
  const groups = Map.groupBy(articles, (article) => article.category)
  const order = ['Videos', 'Projects', 'Travel', 'Journal', 'Devlog']
  const rank = (category) =>
    order.includes(category) ? order.indexOf(category) : order.length
  const galleries = []
  const lists = []
  for (const [category, items] of [...groups].sort(
    ([a], [b]) => rank(a) - rank(b),
  )) {
    const gallery = items[0].view === 'gallery'
    const name = escape(category)
    const cards = items
      .map((item) => {
        if (item.view !== items[0].view)
          throw new Error('Inconsistent view for ' + category)
        const { title, url, link, city, language, cover, tags, chapters } = item
        const [location] = cities[city]
        const target = `href="${escape(link ?? url)}" ${locationAttributes(city)}`
        const label = `<span lang="${language}">${escape(title)}</span>`
        if (gallery) {
          const thumbnail = cover
            ? `<div class="aspect-video overflow-hidden rounded-xs bg-slate-800 ring-1 ring-white/10"><img class="size-full object-cover motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-105" loading="lazy" alt="" src="${escape(cover)}"></div>`
            : ''
          return `<a ${target} class="group flex min-w-0 snap-start flex-col gap-2 rounded border border-white/10 bg-[#16191f] p-2 text-[13px] leading-5 transition-colors hover:border-blue-400/60 hover:text-blue-200 focus-visible:outline-blue-300">${thumbnail}${label}
        <span class="mt-auto flex flex-wrap gap-1 text-[10px] text-slate-400">${tags.map((tag) => `<span class="rounded-sm bg-blue-400/10 px-1.5 text-blue-200">#${escape(tag)}</span>`).join('') || escape(location)}</span></a>`
        }
        const date = chapters?.find((chapter) => chapter.date)?.date
        const detail = link ? (link === '/' ? 'steeport' : 'github.com') : date
        return `<a ${target} class="flex min-h-11 items-center gap-2 border-b border-white/5 px-3 py-2 text-[13px] transition-colors hover:bg-blue-400/5 hover:text-blue-200 focus-visible:outline-blue-300 lg:px-5">
      ${label}<span class="ml-auto hidden shrink-0 rounded-sm border border-teal-300/10 bg-teal-300/5 px-1.5 text-[10px] text-teal-200/80 sm:inline" aria-hidden="true" data-category="${name}">${name}</span>
      <span aria-hidden="true" class="ml-auto w-24 shrink-0 text-right text-[11px] text-slate-400 sm:ml-0">${escape(detail ?? location.split(',')[0])}</span></a>`
      })
      .join('')
    if (gallery)
      galleries.push(`<section class="relative border-b border-white/10 bg-linear-to-b from-blue-400/5 to-transparent px-4 py-6 lg:px-7">
      <div class="mb-3 flex items-center justify-between"><h2 class="flex items-center gap-2 font-semibold"><span data-category="${name}">${name}</span><span data-count aria-hidden="true" class="text-xs font-normal text-slate-500">${items.length}</span></h2><div data-controls class="flex gap-1"></div></div>
      <div data-carousel class="grid auto-cols-[min(85%,14rem)] grid-flow-col snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 motion-safe:scroll-smooth [scrollbar-width:thin]">${cards}</div></section>`)
    else
      lists.push(
        `<section data-list="${name}"><h2 data-category="${name}" class="px-3 pt-3 text-xs text-blue-300 sm:sr-only">${name}</h2>${cards}</section>`,
      )
  }
  return (
    galleries.join('') +
    `<div id="index" class="relative mt-2 border-y border-white/10 lg:grid lg:grid-cols-[9rem_1fr]">
  <div id="filters" hidden class="flex flex-wrap border-b border-white/10 py-3 lg:flex-col lg:border-r lg:border-b-0 lg:py-5"></div>
  <div class="min-w-0 lg:py-3">${lists.join('')}</div></div>`
  )
}

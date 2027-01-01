import { Contents } from '#blog/contents'
import { Brand, gridBackground } from '#blog/shared'
import { renderToStaticMarkup } from 'react-dom/server'

import type { ArticleContent, Chapter, Outline } from '@/features/blog/types'

interface ArticleData extends ArticleContent {
  category: string
  video?: string
  intro?: string
}
function renderChapter({ date, title, html }: Chapter, i: number) {
  return (
    renderToStaticMarkup(
      <>
        <div className="mb-3 flex items-center gap-3 text-xs text-slate-400">
          <span className="text-blue-300">
            § {String(i + 1).padStart(2, '0')}
          </span>
          {date && <time dateTime={date}>{date}</time>}
        </div>
        {title && (
          <h2 className="mb-5 text-xl font-semibold text-balance text-slate-100 sm:text-2xl">
            {title}
          </h2>
        )}
      </>,
    ) + html
  )
}

export function Article({
  article,
  toc,
  city,
}: {
  article: ArticleData
  toc: Outline
  city: string
}) {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#101216]">
        <div className="mx-auto flex h-12 max-w-6xl items-center gap-3 border-x border-white/10 px-5 text-sm">
          <Brand />
          <a href="/blog/" className="text-slate-300 hover:text-cyan-300">
            Blog
          </a>
          <span aria-hidden="true" className="text-slate-600">
            /
          </span>
          <span className="truncate text-xs text-slate-400">
            {article.title}
          </span>
        </div>
      </header>
      <main
        className={`mx-auto min-h-[calc(100dvh-3rem)] border-x border-white/10 ${toc.length ? 'max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_17rem]' : 'max-w-4xl'}`}
      >
        {toc.length > 0 && (
          <aside
            data-outline={JSON.stringify(toc)}
            className="sticky top-12 z-10 self-start border-b border-white/10 bg-[#12151b] lg:top-16 lg:col-start-2 lg:row-start-1 lg:border-b-0 lg:bg-transparent"
          >
            <Contents toc={toc} />
          </aside>
        )}
        <article
          lang={article.language}
          className={`min-w-0 bg-[#101216] ${toc.length ? 'lg:col-start-1 lg:row-start-1 lg:border-r lg:border-white/10' : ''}`}
        >
          <header
            className={`border-b border-white/10 ${gridBackground} px-5 py-10 sm:px-12 sm:py-14`}
          >
            <div className="mb-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="rounded-sm border border-teal-300/10 bg-teal-300/5 px-2 py-1 text-teal-200">
                {article.category}
              </span>
              {city}
            </div>
            <h1 className="text-3xl leading-tight font-semibold text-balance sm:text-4xl">
              {article.title}
            </h1>
          </header>
          <div className="markdown px-5 pb-20 text-[15px] leading-8 wrap-anywhere text-slate-300 sm:px-12 sm:text-base">
            {article.video && (
              <video
                className="mt-8 aspect-video w-full rounded border border-white/10 bg-black"
                controls
                playsInline
                preload="none"
                poster={`/films/${article.video}.jpg`}
                src={`/films/${article.video}.mp4`}
              />
            )}
            {article.intro && (
              <div
                className="py-4"
                dangerouslySetInnerHTML={{ __html: article.intro }}
              />
            )}
            {article.chapters.map((chapter, i) => (
              <section
                key={chapter.id}
                id={chapter.id}
                className="scroll-mt-28 border-t border-white/10 py-8 lg:scroll-mt-20"
                dangerouslySetInnerHTML={{
                  __html: renderChapter(chapter, i),
                }}
              />
            ))}
          </div>
        </article>
      </main>
    </>
  )
}

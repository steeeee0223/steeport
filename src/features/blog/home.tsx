import { Brand, gridBackground } from '#blog/shared'
import { useEffect, useRef, useState } from 'react'

import type { Catalog, City, Group, Item } from '@/features/blog/types'

type Labels = typeof import('@/i18n/resources/en/blog.json') & {
  projects: string
  travel: string
}
function Globe({ home }: { home: City }) {
  return (
    <aside
      data-city={home[0]}
      data-lng={home[1]}
      data-lat={home[2]}
      hidden
      className={`relative min-h-0 border-r border-white/10 ${gridBackground}`}
    >
      <div className="absolute top-1/2 left-1/2 aspect-square w-[min(94%,72dvh)] -translate-x-1/2 -translate-y-1/2">
        <div
          id="earth"
          className="size-full overflow-hidden rounded-full"
        ></div>
        {/* Aceternity UI 3D Pin (Manu Arora), adapted for a projected globe location. */}
        <div
          id="pin"
          hidden
          className="pointer-events-none absolute top-0 left-0"
        >
          <div className="absolute -translate-x-1/2 -translate-y-1/2 rotate-x-[68deg]">
            <div className="relative size-36" id="waves"></div>
          </div>
          <div className="absolute bottom-0 h-24 w-px bg-linear-to-t from-cyan-300 to-cyan-400/20 shadow-[0_0_6px_#22d3ee]"></div>
          <div className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-100 shadow-[0_0_9px_3px_#06b6d4]"></div>
          <div
            id="city"
            className="absolute bottom-24 -translate-x-1/2 rounded-full border border-cyan-300/25 bg-slate-950/95 px-3 py-1 text-xs whitespace-nowrap text-cyan-50 shadow-lg"
          ></div>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-5 bottom-5 flex items-center justify-center gap-2 text-[11px] tracking-wide text-slate-400"
      >
        <span className="size-1.5 rounded-full bg-cyan-300"></span>
        <span id="coordinates"></span>
      </div>
    </aside>
  )
}
function Carousel({
  labels,
  children,
}: {
  labels: Labels
  children: React.ReactNode
}) {
  const row = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState([true, false])
  useEffect(() => {
    const el = row.current!
    function update() {
      const start = el.scrollLeft <= 1
      const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
      setEdges((previous) =>
        previous[0] === start && previous[1] === end ? previous : [start, end],
      )
    }
    const observer = new ResizeObserver(update)
    observer.observe(el)
    for (const child of el.children) observer.observe(child)
    el.addEventListener('scroll', update)
    update()
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [children])
  return (
    <>
      <div data-controls="" className="flex gap-1">
        {[labels.previousVideos, labels.nextVideos].map((label, i) => (
          <button
            key={label}
            aria-label={label}
            disabled={edges[i]}
            className="size-9 cursor-pointer rounded border border-white/10 text-lg hover:bg-white/10 disabled:cursor-default disabled:opacity-30"
            onClick={() => {
              const el = row.current!
              el.scrollBy({ left: (i ? 1 : -1) * el.clientWidth })
            }}
          >
            {i ? '→' : '←'}
          </button>
        ))}
      </div>
      <div
        ref={row}
        data-carousel=""
        className="col-span-2 grid auto-cols-[min(85%,14rem)] grid-flow-col snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 motion-safe:scroll-smooth [scrollbar-width:thin]"
      >
        {children}
      </div>
    </>
  )
}
interface LabeledGroup extends Group {
  label: string
}

function Card({
  item,
  group: { category, label, gallery },
  visit,
}: {
  item: Item
  group: LabeledGroup
  visit?: (el: HTMLElement) => void
}) {
  const [city, lng, lat] = item.city
  return (
    <a
      href={item.href}
      data-city={city}
      data-lng={lng}
      data-lat={lat}
      onFocus={(e) => visit?.(e.currentTarget)}
      onPointerEnter={(e) => visit?.(e.currentTarget)}
      className={
        gallery
          ? 'group flex min-w-0 snap-start flex-col gap-2 rounded border border-white/10 bg-[#16191f] p-2 text-[13px] leading-5 transition-colors hover:border-blue-400/60 hover:text-blue-200 focus-visible:outline-blue-300'
          : 'flex min-h-11 items-center gap-2 border-b border-white/5 px-3 py-2 text-[13px] transition-colors hover:bg-blue-400/5 hover:text-blue-200 focus-visible:outline-blue-300 lg:px-5'
      }
    >
      {gallery && item.cover && (
        <div className="aspect-video md:[@media(max-height:540px)]:hidden overflow-hidden rounded-xs bg-slate-800 ring-1 ring-white/10">
          <img
            className="size-full object-cover motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-105"
            loading="lazy"
            alt=""
            src={item.cover}
          />
        </div>
      )}
      <span lang={item.language}>{item.title}</span>
      {gallery ? (
        <span className="mt-auto flex flex-wrap gap-1 text-[10px] text-slate-400">
          {item.tags.length
            ? item.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-sm bg-blue-400/10 px-1.5 text-blue-200"
                >
                  #{tag}
                </span>
              ))
            : city}
          <time className="ml-auto" dateTime={item.date}>
            {item.date}
          </time>
        </span>
      ) : (
        <>
          <span
            className="ml-auto shrink-0 rounded-sm border border-teal-300/10 bg-teal-300/5 px-1.5 text-[10px] text-teal-200/80"
            aria-hidden="true"
            data-category={category}
          >
            {label}
          </span>
          <time
            dateTime={item.date}
            className="w-24 shrink-0 text-right text-[11px] text-slate-400"
          >
            {item.date}
          </time>
        </>
      )}
    </a>
  )
}
function filterCatalog(
  catalog: Catalog,
  labels: Labels,
  query: string,
  filter: string,
) {
  const term = query.trim().toLowerCase()
  const names: Record<string, string> = {
    ...labels.categories,
    Projects: labels.projects,
    Travel: labels.travel,
  }
  const groups = catalog.groups.map((group) => {
    const label = names[group.category] ?? group.category
    if (!term) return { ...group, label }
    const items = group.items.filter((item) =>
      [
        item.title,
        item.city[0],
        label,
        group.gallery ? item.tags.map((tag) => '#' + tag).join(' ') : item.date,
      ]
        .join(' ')
        .toLowerCase()
        .includes(term),
    )
    return { ...group, label, items }
  })
  const videos = groups.filter((g) => g.gallery && g.items.length)
  const lists = groups.filter((g) => !g.gallery)
  const visible = lists.filter(
    (g) => g.items.length && (!filter || filter === g.category),
  )
  const rows = visible
    .flatMap((group) => group.items.map((item) => ({ group, item })))
    .sort((a, b) => b.item.date.localeCompare(a.item.date))
  return { videos, lists, rows }
}

export function Home({
  catalog,
  labels,
  visit,
}: {
  catalog: Catalog
  labels: Labels
  visit?: (el: HTMLElement) => void
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLElement>(null)
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        document.activeElement !== search.current &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault()
        search.current?.focus()
      }
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  }, [])
  useEffect(() => {
    list.current?.scrollTo(0, 0)
  }, [query, filter])
  const { videos, lists, rows } = filterCatalog(catalog, labels, query, filter)
  function cards(group: LabeledGroup) {
    return group.items.map((item) => (
      <Card key={item.href} item={item} group={group} visit={visit} />
    ))
  }
  return (
    <>
      <header className="sticky top-0 z-10 shrink-0 border-b border-white/10 bg-[#101216]">
        <div className="mx-auto flex h-12 max-w-[86rem] items-center gap-3 border-x border-white/10 px-5 text-sm">
          <Brand />
          <h1 className="text-slate-300">Blog</h1>
          <label
            id="search"
            className="ml-auto flex items-center gap-2 rounded border border-white/10 bg-white/3 px-2 py-1 focus-within:border-blue-400"
          >
            <svg
              aria-hidden="true"
              className="size-3.5 text-slate-400"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="6.5" cy="6.5" r="5" />
              <path d="m10 10 5 5" />
            </svg>

            <input
              type="search"
              className="w-20 text-xs outline-none sm:w-36"
              placeholder={labels.searchLabel}
              aria-label={labels.searchLabel}
              ref={search}
              value={query}
              onChange={(e) => {
                setFilter('')
                setQuery(e.target.value)
              }}
            />
            <kbd className="hidden text-xs text-slate-400 sm:block">/</kbd>
          </label>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[86rem] border-x border-white/10 md:grid md:min-h-0 md:flex-1 md:grid-rows-[minmax(0,1fr)] md:has-[aside:not([hidden])]:grid-cols-[38%_minmax(0,1fr)]">
        <Globe home={catalog.home} />
        <div className="md:flex md:min-h-0 md:flex-col min-w-0 bg-[radial-gradient(ellipse_95%_60%_at_0%_0%,#2563eb26,transparent_75%),radial-gradient(ellipse_90%_70%_at_100%_35%,#8055e71a,transparent_78%),radial-gradient(ellipse_85%_60%_at_20%_100%,#0891b214,transparent_80%)] text-sm">
          {videos.map((g) => (
            <section
              key={g.category}
              className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-y-3 border-b border-white/10 bg-linear-to-b from-blue-400/5 to-transparent px-4 py-6 lg:px-7 md:[@media(max-height:640px)]:py-1"
            >
              <h2 className="flex items-center gap-2 font-semibold">
                <span data-category={g.category}>{g.label}</span>
                <span
                  data-count=""
                  aria-hidden="true"
                  className="text-xs font-normal text-slate-500"
                >
                  {g.items.length}
                </span>
              </h2>
              <Carousel labels={labels}>{cards(g)}</Carousel>
            </section>
          ))}
          {lists.some((g) => g.items.length > 0) && (
            <div
              id="index"
              className="mt-2 min-h-0 border-y border-white/10 md:grid md:flex-1 md:grid-cols-[7rem_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] lg:grid-cols-[9rem_minmax(0,1fr)]"
            >
              <div
                id="filters"
                className="flex flex-wrap border-b border-white/10 py-3 md:flex-col md:flex-nowrap md:border-r md:border-b-0 lg:py-5 md:[@media(max-height:600px)]:py-0"
              >
                {[{ category: '', label: labels.all }, ...lists].map(
                  ({ category: key, label }) => (
                    <button
                      key={key}
                      value={key}
                      aria-pressed={filter === key}
                      onClick={() => setFilter(key)}
                      className="cursor-pointer border-l-2 border-transparent px-3 py-1.5 text-left text-xs text-slate-400 md:[@media(max-height:600px)]:py-0.5 hover:text-slate-100 aria-pressed:border-blue-400 aria-pressed:bg-blue-500/15 aria-pressed:text-blue-300"
                    >
                      {label}
                    </button>
                  ),
                )}
              </div>
              <section
                ref={list}
                className="relative min-w-0 md:overflow-y-auto md:overscroll-contain lg:py-3"
              >
                {rows.map(({ group, item }) => (
                  <Card
                    key={item.href}
                    item={item}
                    group={group}
                    visit={visit}
                  />
                ))}
              </section>
            </div>
          )}
          {!videos.length && !rows.length && (
            <p id="empty" role="status" className="p-6 text-slate-400">
              {labels.noResults}
            </p>
          )}
        </div>
      </main>
    </>
  )
}

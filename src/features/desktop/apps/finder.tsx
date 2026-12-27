import {
  ChevronLeft,
  CodeXml,
  Film,
  Folder,
  LayoutGrid,
  List,
  NotebookPen,
  Play,
  Table2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { gallery } from 'virtual:books'

import { Travel } from '@/features/desktop/apps/travel'
import { type Film as Movie } from '@/features/desktop/apps/tv'
import { cn } from '@/features/desktop/cupertino/utils'
import { language, strings } from '@/features/desktop/preferences'
import {
  films,
  github,
  projects as portfolio,
  tvFilms,
} from '@/features/desktop/projects'
import { type OpenApp } from '@/features/desktop/registry'

const projects = [
  ...portfolio,
  {
    id: 'travel',
    cover: './mac/travel.svg',
    name: 'Travel',
    type: strings.travel,
    summary: '京都・大阪 · 西班牙 · 奧地利・匈牙利',
  },
  {
    id: 'tv',
    cover: './films/steeport-tv-cover.jpg',
    name: 'Steeport TV',
    type: strings.film,
    summary: tvFilms.map((film) => film.name).join(' · '),
  },
]

const photos = gallery.map((item) => ({
  ...item,
  name: item.labels[language.id].title,
  caption: item.labels[language.id].caption,
}))
type Project = (typeof projects)[number] & { flag?: string }
type Photo = (typeof photos)[number]
type Media = Movie | Photo

function Preview({ item, close }: { item: Photo; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="m-auto w-[min(720px,90vw)] max-w-none overflow-auto rounded-xl border-none bg-[#17191b] p-0 text-white shadow-2xl backdrop:bg-[#10182099]"
      aria-label={item.name}
      onClose={close}
      onCancel={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === 'Escape') event.stopPropagation()
      }}
    >
      <div className="flex items-center justify-between py-2 pr-3 pl-4 [&_button]:rounded-md [&_button]:p-1.5 [&_button:hover]:bg-white/20">
        <strong>{item.name}</strong>
        <button
          aria-label={strings.closePreview}
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
      </div>
      <img
        className="max-h-[62vh] w-full bg-[#101214] object-contain"
        src={item.src}
        alt={item.name}
      />
      <div className="px-[18px] py-3.5 [&_a]:text-[#95caff] [&_a:hover]:underline [&_p]:mb-2">
        <p>{item.caption}</p>
        <a href={item.url} target="_blank" rel="noopener noreferrer">
          {strings.readJournal} ↗
        </a>
      </div>
    </dialog>
  )
}

function Story({ project, open }: { open: OpenApp; project: Project }) {
  return (
    <article className="p-[clamp(24px,5%,42px)] leading-[1.8]">
      <div className="flex items-center gap-5 border-b border-[#e9ebee] pb-6 @max-[400px]:items-start @max-[400px]:gap-3">
        <div className="grid size-[72px] shrink-0 place-items-center rounded-2xl bg-[#eff3f8] @max-[400px]:size-[52px] [&_img]:w-[42px] @max-[400px]:[&_img]:w-[30px]">
          <img src={project.cover} alt="" />
        </div>
        <div>
          <span className="text-[10px] tracking-[0.08em] text-[#798494]">
            {strings.library}
          </span>
          <h1 className="my-1 text-[28px] leading-tight font-bold tracking-tight">
            {project.name}
          </h1>
          <p className="text-xs text-[#6e7784]">{project.summary}</p>
        </div>
      </div>
      <div className="max-w-[620px] [&_p]:my-5 [&_p]:text-[#414b57]">
        <p>{strings.kitIntro}</p>
        <p>{strings.kitChallenge}</p>
        <footer className="mt-[26px] flex flex-wrap items-center gap-2.5 text-xs text-[#344253] [&>*]:rounded-[7px] [&>*]:bg-[#edf1f6] [&>*]:px-3 [&>*]:py-2 [&>*:hover]:brightness-90 [&>button:first-child]:bg-[#1676de] [&>button:first-child]:text-white">
          <button onClick={() => open('play')}>{strings.tryTable}</button>
          <button onClick={() => open('browser')}>{strings.docs}</button>
          <a
            href={github + '/notion-kit'}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub ↗
          </a>
        </footer>
      </div>
    </article>
  )
}

function FileItem({
  item,
  list,
  onOpen,
}: {
  item: Media | Project
  list: boolean
  onOpen: () => void
}) {
  const file = cn(
    'flex min-w-0 gap-3 rounded-xl p-2.5 text-left hover:bg-[#e8f2ff] focus-visible:bg-[#e8f2ff]',
    list ? 'items-center' : 'flex-col',
  )
  const video = 'file' in item
  const photo = 'src' in item
  const thumbnail = cn(
    'relative grid aspect-[1.55] shrink-0 place-items-center overflow-hidden rounded-[9px] shadow-sm [&_img]:size-full [&_img]:min-h-0 [&_img]:object-cover',
    list && 'w-16',
    (video || photo) && 'bg-[#202b30]',
    'id' in item &&
      item.id === 'kit' &&
      'bg-[#f1f5fa] bg-[linear-gradient(#b8c7da44_1px,transparent_1px),linear-gradient(90deg,#b8c7da44_1px,transparent_1px)] bg-size-[14px_14px] [&_img]:h-auto! [&_img]:w-[30%]! [&_img]:-rotate-7 [&_img]:bg-white [&_img]:object-contain!',
  )
  let src: string
  let description: string
  if (video) {
    src = `./films/${item.file}.jpg`
    description = strings.video + ' · MP4 · ' + item.duration
  } else if (photo) {
    src = item.src
    description = item.date
  } else {
    src = item.cover
    description = item.summary
  }

  return (
    <button className={cn(file)} onClick={onOpen}>
      <span className={thumbnail}>
        {'id' in item && item.flag ? (
          <span className="grid size-full place-items-center bg-sky-50 text-4xl">
            {item.flag}
          </span>
        ) : (
          <img alt="" loading={photo ? 'lazy' : undefined} src={src} />
        )}
        {'id' in item &&
          destinations.some((destination) => destination.id === item.id) && (
            <span className="absolute bottom-2 left-2 rounded bg-white/90 p-1 text-blue-600">
              <Folder />
            </span>
          )}
        {video && (
          <span className="absolute grid size-[38px] place-items-center rounded-full bg-black/60 text-white">
            <Play fill="currentColor" />
          </span>
        )}
      </span>
      <span className="file-info grid gap-1 [&_span]:text-xs [&_span]:text-[#676b73]">
        <strong>{item.name}</strong>
        <span>{description}</span>
      </span>
    </button>
  )
}

const destinations: Project[] = [
  {
    id: 'kyoto-osaka',
    name: '京都・大阪',
    summary: '2025.10.03 – 10.11',
    flag: '🇯🇵',
    cover: './mac/travel.svg',
    type: strings.travel,
  },
  {
    id: 'spain',
    flag: '🇪🇸',
    name: '西班牙',
    summary: '2025.01',
    cover: './mac/travel.svg',
    type: strings.travel,
  },
  {
    id: 'austria-hungary',
    flag: '🇦🇹 🇭🇺',
    name: '奧地利・匈牙利',
    summary: '2026.03 – 04',
    cover: './mac/travel.svg',
    type: strings.travel,
  },
]
const documents: Project[] = [
  {
    id: 'itinerary',
    name: 'Itinerary',
    summary: '每日行程',
    type: strings.travel,
    cover: './mac/travel.svg',
  },
]
const collections = new Map<string, (Media | Project)[]>([
  ['travel', destinations],
  ['kyoto-osaka', documents],
  ['spain', documents],
  ['austria-hungary', documents],
  ['films', films],
  ['tv', tvFilms],
  ['steeport', photos],
])
const all = strings.allProjects
const projectTypes = new Set(projects.map((p) => p.type))
projectTypes.delete(strings.travel)
const categories = [
  { name: all, Icon: Folder },
  ...Array.from(projectTypes, (name) => ({
    name,
    Icon: name === strings.film ? Film : CodeXml,
  })),
]

export function Finder({
  open,
  playFilm,
}: {
  open: OpenApp
  playFilm: (film: Movie) => void
}) {
  const [category, setCategory] = useState(all)
  const [list, setList] = useState(false)
  const [path, setPath] = useState<Project[]>([])
  const [preview, setPreview] = useState<Photo>()
  const controls =
    'flex items-center gap-2 rounded-[7px] px-2.5 py-1.5 hover:bg-[#e8f2ff] focus-visible:bg-[#e8f2ff] aria-pressed:bg-[#dce3eb] aria-pressed:font-semibold'
  const files = cn(
    'finder-files grid gap-2.5 p-4 @max-[575px]:p-2',
    list
      ? 'grid-cols-1 gap-0.5'
      : 'grid-cols-[repeat(auto-fill,minmax(min(190px,100%),1fr))] @max-[575px]:grid-cols-[repeat(auto-fill,minmax(min(150px,100%),1fr))]',
  )
  const items = projects.filter((p) => category === all || category === p.type)
  const current = path.at(-1)
  const entries = current ? collections.get(current.id) : items
  const categoryTitle = category === all ? strings.sideProjects : category
  const itemCount = strings.itemCount(items.length)
  return (
    <div className="finder flex h-full bg-mac-window text-[13px] leading-normal text-mac-label @max-[575px]:flex-col [&_svg:not(article_svg)]:size-4 [&_svg:not(article_svg)]:shrink-0">
      <div className="flex w-[164px] shrink-0 flex-col overflow-auto border-r border-mac-separator bg-[#eff2f5] px-2 py-2.5 @max-[575px]:w-full @max-[575px]:flex-row @max-[575px]:p-1.5 @max-[575px]:text-xs @max-[575px]:whitespace-nowrap [&_strong]:mx-2 [&_strong]:mt-3 [&_strong]:mb-1.5 [&_strong]:text-[11px] [&_strong]:text-[#73777e] @max-[575px]:[&_strong]:hidden [&_svg]:text-[#1682eb]">
        <strong>{strings.favorites}</strong>
        {categories.map(({ name, Icon }) => (
          <button
            className={controls}
            key={name}
            aria-pressed={category === name}
            onClick={() => {
              setCategory(name)
              setPath([])
            }}
          >
            <Icon />
            {name}
          </button>
        ))}
        <strong>{strings.shortcuts}</strong>
        <button
          className={cn(controls, '@max-[575px]:hidden')}
          onClick={() => open('play')}
        >
          <Table2 />
          {strings.playground}
        </button>
        <button
          className={cn(controls, '@max-[575px]:hidden')}
          onClick={() => open('notes')}
        >
          <NotebookPen />
          {strings.notes}
        </button>
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1 border-b border-mac-separator px-4 py-2.5 [&_strong]:mr-auto [&_strong]:truncate [&_strong]:text-sm">
          {current && (
            <button
              className={controls}
              aria-label={strings.backToProjects}
              onClick={() => setPath(path.slice(0, -1))}
            >
              <ChevronLeft />
            </button>
          )}
          <strong>{current?.name ?? categoryTitle}</strong>
          {entries && (
            <>
              <button
                className={controls}
                aria-label={strings.gridView}
                aria-pressed={!list}
                onClick={() => setList(false)}
              >
                <LayoutGrid />
              </button>
              <button
                className={controls}
                aria-label={strings.listView}
                aria-pressed={list}
                onClick={() => setList(true)}
              >
                <List />
              </button>
            </>
          )}
        </div>
        <div
          className="flex-1 overflow-auto"
          key={(current?.id ?? '') + category}
        >
          {entries ? (
            <div className={files}>
              {entries.map((item) => (
                <FileItem
                  key={'id' in item ? item.id : item.name}
                  item={item}
                  list={list}
                  onOpen={() => {
                    if ('id' in item) setPath([...path, item])
                    else if ('file' in item) playFilm(item)
                    else setPreview(item)
                  }}
                />
              ))}
            </div>
          ) : current?.id === 'itinerary' ? (
            <Travel destination={path.at(-2)?.id} />
          ) : (
            current && <Story open={open} project={current} />
          )}
        </div>
        <div className="flex items-center gap-2 border-t border-mac-separator bg-[#fafafa] px-4 py-1.5 text-xs text-[#676b73] [&_svg]:text-[#1682eb]">
          <Folder />
          <span className="truncate">
            {[category, ...path.map((item) => item.name)].join(' / ')}
            {!current && ' · ' + itemCount}
          </span>
        </div>
      </div>
      {preview && (
        <Preview
          key={preview.name}
          item={preview}
          close={() => setPreview(undefined)}
        />
      )}
    </div>
  )
}

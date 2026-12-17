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

import { cn } from '../cupertino/utils'
import { t } from '../preferences'
import { filmType, github, projects } from '../projects'
import { type OpenApp } from '../registry'

const films = [
  { file: 'tokyo-2026', name: 'Tokyo 2026' },
  { file: 'film-0523', name: '0523' },
]

const photos = gallery.map((item) => ({
  ...item,
  name: t(item.english.title, item.title),
  caption: t(item.english.caption, item.caption),
}))
type Project = (typeof projects)[number]
type Media = (typeof films)[number] | (typeof photos)[number]

function Preview({ item, close }: { item: Media; close: () => void }) {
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
          aria-label={
            'file' in item
              ? t('Close player', '關閉播放器')
              : t('Close preview', '關閉預覽')
          }
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
      </div>
      {'file' in item ? (
        <video
          className="max-h-[min(65vh,600px)] w-full bg-black"
          controls
          autoPlay
          playsInline
          poster={`./films/${item.file}.jpg`}
          src={`./films/${item.file}.mp4`}
        />
      ) : (
        <>
          <img
            className="max-h-[62vh] w-full bg-[#101214] object-contain"
            src={item.src}
            alt={item.name}
          />
          <div className="px-[18px] py-3.5 [&_a]:text-[#95caff] [&_a:hover]:underline [&_p]:mb-2">
            <p>{item.caption}</p>
            <a href={item.url} target="_blank" rel="noopener noreferrer">
              {t('Read journal entry', '閱讀開發日誌')} ↗
            </a>
          </div>
        </>
      )}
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
            {t('DEVELOPMENT / COMPONENT LIBRARY', '開發 / 元件庫')}
          </span>
          <h1 className="my-1 text-[28px] leading-tight font-bold tracking-tight">
            {project.name}
          </h1>
          <p className="text-xs text-[#6e7784]">{project.summary}</p>
        </div>
      </div>
      <div className="max-w-[620px] [&_p]:my-5 [&_p]:text-[#414b57]">
        <p>
          {t(
            'I love the way Notion feels. I started Notion Kit to find out how its components work, by building them myself.',
            '我喜歡 Notion 的介面，好奇它的元件是怎麼做出來的，於是開始自己動手做 Notion Kit。',
          )}
        </p>
        <p>
          {t(
            'My biggest challenge was recreating the database table view so I could reuse it in my own web apps. I built a plugin registry to make adding new property types easier.',
            '我最想挑戰的是重現資料庫的表格檢視，讓我能在自己的網頁應用裡自由使用。我設計了 plugin registry，方便擴充新的欄位屬性。',
          )}
        </p>
        <footer className="mt-[26px] flex flex-wrap items-center gap-2.5 text-xs text-[#344253] [&>*]:rounded-[7px] [&>*]:bg-[#edf1f6] [&>*]:px-3 [&>*]:py-2 [&>*:hover]:brightness-90 [&>button:first-child]:bg-[#1676de] [&>button:first-child]:text-white">
          <button onClick={() => open('play')}>
            {t('Try table view', '試用表格')}
          </button>
          <button onClick={() => open('browser')}>{t('Docs', '文件')}</button>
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
    description = t('Video', '影片') + ' · MP4'
  } else if (photo) {
    src = item.src
    description = item.date
  } else {
    src = item.cover
    description = item.summary
  }

  return (
    <button className={file} onClick={onOpen}>
      <span className={thumbnail}>
        <img alt="" loading={photo ? 'lazy' : undefined} src={src} />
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

const collections = new Map<string, Media[]>([
  ['films', films],
  ['steeport', photos],
])
const all = t('All projects', '所有專案')
const projectTypes = new Set(projects.map((p) => p.type))
const categories = [
  { name: all, Icon: Folder },
  ...Array.from(projectTypes, (name) => ({
    name,
    Icon: name === filmType ? Film : CodeXml,
  })),
]

export function Finder({ open }: { open: OpenApp }) {
  const [category, setCategory] = useState(all)
  const [list, setList] = useState(false)
  const [selected, setSelected] = useState('')
  const [preview, setPreview] = useState<Media>()
  const controls =
    'flex items-center gap-2 rounded-[7px] px-2.5 py-1.5 hover:bg-[#e8f2ff] focus-visible:bg-[#e8f2ff] aria-pressed:bg-[#dce3eb] aria-pressed:font-semibold'
  const files = cn(
    'finder-files grid gap-2.5 p-4 @max-[575px]:p-2',
    list
      ? 'grid-cols-1 gap-0.5'
      : 'grid-cols-[repeat(auto-fill,minmax(min(190px,100%),1fr))] @max-[575px]:grid-cols-[repeat(auto-fill,minmax(min(150px,100%),1fr))]',
  )
  const items = projects.filter((p) => category === all || category === p.type)
  const current = items.find((p) => p.id === selected)
  const entries = current ? collections.get(current.id) : items
  const categoryTitle =
    category === all ? t('Side projects', '個人專案') : category
  const itemCount =
    items.length + t(items.length === 1 ? ' item' : ' items', ' 個項目')
  return (
    <div className="finder flex h-full bg-mac-window text-[13px] leading-normal text-mac-label @max-[575px]:flex-col [&_svg]:size-4 [&_svg]:shrink-0">
      <div className="flex w-[164px] shrink-0 flex-col overflow-auto border-r border-mac-separator bg-[#eff2f5] px-2 py-2.5 @max-[575px]:w-full @max-[575px]:flex-row @max-[575px]:p-1.5 @max-[575px]:text-xs @max-[575px]:whitespace-nowrap [&_strong]:mx-2 [&_strong]:mt-3 [&_strong]:mb-1.5 [&_strong]:text-[11px] [&_strong]:text-[#73777e] @max-[575px]:[&_strong]:hidden [&_svg]:text-[#1682eb]">
        <strong>{t('Favorites', '喜好項目')}</strong>
        {categories.map(({ name, Icon }) => (
          <button
            className={controls}
            key={name}
            aria-pressed={category === name}
            onClick={() => {
              setCategory(name)
              setSelected('')
            }}
          >
            <Icon />
            {name}
          </button>
        ))}
        <strong>{t('Shortcuts', '捷徑')}</strong>
        <button
          className={cn(controls, '@max-[575px]:hidden')}
          onClick={() => open('play')}
        >
          <Table2 />
          {t('Playground', '實驗室')}
        </button>
        <button
          className={cn(controls, '@max-[575px]:hidden')}
          onClick={() => open('notes')}
        >
          <NotebookPen />
          {t('Notes', '備忘錄')}
        </button>
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1 border-b border-mac-separator px-4 py-2.5 [&_strong]:mr-auto [&_strong]:truncate [&_strong]:text-sm">
          {current && (
            <button
              className={controls}
              aria-label={t('Back to projects', '返回專案')}
              onClick={() => setSelected('')}
            >
              <ChevronLeft />
            </button>
          )}
          <strong>{current?.name ?? categoryTitle}</strong>
          {entries && (
            <>
              <button
                className={controls}
                aria-label={t('Grid view', '格狀檢視')}
                aria-pressed={!list}
                onClick={() => setList(false)}
              >
                <LayoutGrid />
              </button>
              <button
                className={controls}
                aria-label={t('List view', '列表檢視')}
                aria-pressed={list}
                onClick={() => setList(true)}
              >
                <List />
              </button>
            </>
          )}
        </div>
        <div className="flex-1 overflow-auto" key={selected + category}>
          {entries ? (
            <div className={files}>
              {entries.map((item) => (
                <FileItem
                  key={'id' in item ? item.id : item.name}
                  item={item}
                  list={list}
                  onOpen={() =>
                    'id' in item ? setSelected(item.id) : setPreview(item)
                  }
                />
              ))}
            </div>
          ) : (
            current && <Story open={open} project={current} />
          )}
        </div>
        <div className="flex items-center gap-2 border-t border-mac-separator bg-[#fafafa] px-4 py-1.5 text-xs text-[#676b73] [&_svg]:text-[#1682eb]">
          <Folder />
          {category}
          {current ? ' / ' + current.name : ' · ' + itemCount}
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

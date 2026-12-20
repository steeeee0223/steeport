import { Check, Globe, Image } from 'lucide-react'
import { useState } from 'react'

import { SearchField } from '@/features/desktop/cupertino/search-field'
import { cn } from '@/features/desktop/cupertino/utils'
import {
  type Wallpaper,
  language,
  languages,
  strings,
  switchLanguage,
  wallpapers,
} from '@/features/desktop/preferences'

const panes = [
  {
    id: 'wallpaper',
    name: strings.wallpaper,
    Icon: Image,
    color: 'bg-mac-teal',
    keywords: 'wallpaper background 桌布 背景 배경화면 hintergrundbild',
  },
  {
    id: 'language',
    name: strings.language,
    Icon: Globe,
    color: 'bg-mac-blue',
    keywords:
      'language 語言 英文 韓文 德文 언어 sprache korean german ' +
      languages.map(({ name }) => name.toLowerCase()).join(' '),
  },
] as const

interface WallpaperProps {
  wallpaper: Wallpaper
  onWallpaper: (item: Wallpaper) => void
}

function WallpaperPane({ wallpaper, onWallpaper }: WallpaperProps) {
  return (
    <>
      <div className="rounded-mac-group bg-mac-group p-4">
        <img
          className="mx-auto aspect-[8/5] w-full max-w-[280px] rounded-[10px] border-[5px] border-[#262628] object-cover shadow-md"
          src={wallpaper.src}
          alt={wallpaper.name}
        />
        <p className="mt-3 text-center font-medium">{wallpaper.name}</p>
      </div>
      <h3 className="mt-5 mb-2 px-2.5 font-semibold">
        {strings.illustrations}
      </h3>
      <div className="grid grid-cols-2 gap-4 rounded-mac-group bg-mac-group p-4">
        {wallpapers.map((item) => (
          <button
            key={item.id}
            aria-pressed={item === wallpaper}
            className="group flex flex-col items-center gap-2.5 text-mac-subheadline"
            onClick={() => onWallpaper(item)}
          >
            <img
              className="aspect-[8/5] w-full rounded-lg shadow-sm ring-1 ring-black/10 group-hover:brightness-95 group-aria-pressed:outline-3 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-mac-blue"
              src={item.src}
              alt=""
            />
            {item.name}
          </button>
        ))}
      </div>
    </>
  )
}

function LanguagePane() {
  return (
    <>
      <h3 className="mb-2 px-2.5 font-semibold">{strings.preferredLanguage}</h3>
      <div className="divide-y divide-mac-separator rounded-mac-group bg-mac-group px-2.5">
        {languages.map((option) => (
          <button
            key={option.id}
            lang={option.lang}
            aria-pressed={option === language}
            onClick={() => switchLanguage(option)}
            className="flex min-h-10 w-full items-center justify-between hover:text-mac-link"
          >
            {option.name}
            {option === language && (
              <Check className="size-4 text-mac-blue" aria-hidden />
            )}
          </button>
        ))}
      </div>
      <p className="mt-2 px-2.5 text-mac-subheadline text-mac-label-secondary">
        {strings.languageNotice}
      </p>
    </>
  )
}

export function Settings(props: WallpaperProps) {
  const [query, setQuery] = useState('')
  const [current, setCurrent] = useState<(typeof panes)[number]>(panes[0])
  const matches = panes.filter((pane) =>
    pane.keywords.includes(query.trim().toLowerCase()),
  )
  function select(pane: (typeof panes)[number]) {
    setQuery('')
    setCurrent(pane)
  }
  return (
    <div className="flex h-full font-sans text-mac-body text-mac-label select-none @max-[580px]:flex-col">
      <aside className="w-[232px] shrink-0 overflow-auto border-r border-mac-separator mac-material-sidebar px-2.5 py-3 @max-[580px]:max-h-1/2 @max-[580px]:w-full @max-[580px]:py-2">
        <SearchField
          variant="filled"
          size="lg"
          placeholder={strings.search}
          aria-label={strings.searchSettings}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            if (e.key === 'Enter' && matches[0]) select(matches[0])
            if (e.key === 'Escape' && query) {
              e.stopPropagation()
              setQuery('')
            }
          }}
        />
        <div className="my-3 flex items-center gap-2 px-2 @max-[580px]:hidden">
          <span className="grid size-[38px] place-items-center rounded-full bg-linear-to-b from-[#a6adba] to-[#888f9e] text-[15px] font-semibold text-white">
            SY
          </span>
          <div>
            <strong className="font-semibold">Steve Yu</strong>
            <p className="text-mac-subheadline text-mac-label-secondary">
              Steeport
            </p>
          </div>
        </div>
        <div className="mt-2 flex flex-col @max-[580px]:flex-row">
          {matches.map((pane) => (
            <button
              key={pane.id}
              aria-pressed={pane === current}
              className="flex h-8 flex-1 items-center gap-2 rounded-mac-item px-2 py-1.5 text-left hover:bg-mac-fill-quaternary aria-pressed:bg-mac-sidebar-selection aria-pressed:font-medium"
              onClick={() => select(pane)}
            >
              <pane.Icon
                strokeWidth={2}
                aria-hidden
                className={cn(
                  'size-5 rounded-[5px] p-[3px] text-white',
                  pane.color,
                )}
              />
              {pane.name}
            </button>
          ))}
          {!matches.length && (
            <p className="p-2 text-mac-label-secondary">{strings.noResults}</p>
          )}
        </div>
      </aside>
      <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-mac-window">
        <h2 className="shrink-0 truncate border-b border-mac-separator px-5 py-3 text-mac-title-3 font-semibold @max-[580px]:py-1">
          {current.name}
        </h2>
        <div key={current.id} className="overflow-auto px-5 pt-3 pb-6">
          {current.id === 'wallpaper' ? (
            <WallpaperPane {...props} />
          ) : (
            <LanguagePane />
          )}
        </div>
      </section>
    </div>
  )
}

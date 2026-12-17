import { ChevronLeft, ChevronRight, ExternalLink, RotateCw } from 'lucide-react'
import {
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import githubIcon from 'simple-icons/icons/github.svg'
import linkedinIcon from 'simple-icons/icons/linkedin.svg'

import { t } from '../preferences'
import { github } from '../projects'
import { useNavigation } from '../use-navigation'

const docs: Site = {
  kind: 'embed',
  name: 'Notion Kit Docs',
  url: 'https://notion-ui.vercel.app/docs',
}
type Site = { name: string; url: string } & (
  { kind: 'embed'; embed?: string } | { kind: 'external'; icon: string }
)
const sites: Site[] = [
  docs,
  {
    kind: 'embed',
    name: 'Notion',
    embed: 'https://steeeee.notion.site/ebd/24535e0f492c8051b5fff2467ec32a37',
    url: 'https://steeeee.notion.site/Shih-Wen-Yu-24535e0f492c8051b5fff2467ec32a37?source=copy_link',
  },
  { kind: 'external', name: 'GitHub', url: github, icon: githubIcon },
  {
    kind: 'external',
    name: 'LinkedIn',
    icon: linkedinIcon,
    url: 'https://www.linkedin.com/in/shih-wen-yu-2b0ab1134/',
  },
]

const externalLabel = t('Open in new tab', '在新分頁開啟')

function EmbeddedPage({
  site,
  reload,
}: {
  site: Extract<Site, { kind: 'embed' }>
  reload: () => void
}) {
  const [phase, setPhase] = useState<
    'pending' | 'loading' | 'slow' | 'fading' | 'ready'
  >('pending')
  const loaded = phase === 'ready' || phase === 'fading'
  useEffect(() => {
    if (loaded) return
    const delay = setTimeout(() => setPhase('loading'), 150)
    const timeout = setTimeout(() => setPhase('slow'), 12000)
    return () => {
      clearTimeout(delay)
      clearTimeout(timeout)
    }
  }, [loaded])
  return (
    <>
      <iframe
        className="size-full min-h-0"
        title={site.name}
        src={site.embed ?? site.url}
        inert={!loaded}
        onLoad={() => {
          setPhase(
            phase !== 'loading' ||
              matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'ready'
              : 'fading',
          )
        }}
      />
      {phase !== 'ready' && (
        <div
          className="browser-loading absolute inset-0 grid place-items-center overflow-auto bg-white data-[fading=true]:animate-out data-[fading=true]:duration-200 data-[fading=true]:fade-out"
          data-fading={loaded}
          inert={loaded}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) setPhase('ready')
          }}
          role="status"
          aria-label={t('Loading ', '載入中 · ') + site.name}
        >
          {phase === 'slow' ? (
            <div className="browser-slow p-3 text-center">
              <p className="mb-3">
                {t('This page is taking a while.', '頁面載入時間較長。')}
              </p>
              <button
                className="rounded-lg bg-mac-selection px-3.5 py-1.5 text-white"
                onClick={reload}
              >
                {t('Try again', '重試')}
              </button>
              <a
                className="ml-3 text-mac-link"
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {externalLabel} ↗
              </a>
            </div>
          ) : (
            phase !== 'pending' && (
              <div className="browser-skeleton my-[6%] grid w-[min(80%,660px)] gap-3.5 self-start motion-safe:animate-pulse [&>div]:h-[13px] [&>div]:rounded-md [&>div]:bg-[#ebecef]">
                <div className="w-1/3" />
                <div className="my-3 h-8! w-2/3" />
                <div />
                <div />
                <div className="w-3/4" />
                <div className="my-3 h-[18vh]!" />
                <div />
              </div>
            )
          )}
        </div>
      )}
    </>
  )
}

function AddressBar({
  site,
  visit,
}: {
  site: Site
  visit: (site: Site) => void
}) {
  const [query, setQuery] = useState<string | null>(null)
  const [active, setActive] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const selected = useRef<HTMLButtonElement>(null)
  const matches =
    query === site.url
      ? sites
      : sites.filter((s) =>
          (s.name + ' ' + s.url)
            .toLowerCase()
            .includes(query?.trim().toLowerCase() ?? ''),
        )
  function suggest(value: string | null) {
    setQuery(value)
    setActive(-1)
  }
  function choose(target: Site) {
    input.current?.blur()
    visit(target)
  }
  useEffect(() => {
    selected.current?.scrollIntoView({ block: 'nearest' })
  }, [active])
  return (
    <div className="relative mx-1.5 min-w-0 flex-1">
      <input
        ref={input}
        role="combobox"
        aria-autocomplete="list"
        aria-controls="sites"
        aria-expanded={query !== null}
        aria-activedescendant={active >= 0 ? 'site-' + active : undefined}
        className="w-full rounded-lg border border-black/10 bg-white/60 px-2.5 py-1.5 text-center focus:bg-white focus:outline-[#558feb]"
        aria-label={t('Address', '網址')}
        autoComplete="off"
        spellCheck={false}
        value={query ?? site.url}
        onFocus={(e) => {
          e.currentTarget.select()
          suggest(site.url)
        }}
        onClick={() => {
          if (query === null) suggest(site.url)
        }}
        onChange={(e) => suggest(e.target.value)}
        onBlur={() => suggest(null)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Escape') {
            e.stopPropagation()
            e.currentTarget.blur()
          }
          if (e.key === 'Enter') {
            const target = matches[Math.max(0, active)]
            if (target) choose(target)
          }
          if (
            (e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
            matches.length
          ) {
            e.preventDefault()
            const delta = e.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1
            setActive((active + delta + matches.length) % matches.length)
          }
        }}
      />
      {query !== null && (
        <div
          role="listbox"
          id="sites"
          className="absolute inset-x-0 top-[calc(100%+4px)] max-h-[40vh] overflow-auto rounded-[10px] bg-[#fafafa] p-1 shadow-lg"
        >
          {matches.length
            ? matches.map((s, i) => (
                <button
                  key={s.url}
                  type="button"
                  id={'site-' + i}
                  ref={i === active ? selected : null}
                  role="option"
                  aria-selected={i === active}
                  tabIndex={-1}
                  className="block w-full truncate rounded-md p-1.5 text-left whitespace-pre hover:bg-mac-selection hover:text-white aria-selected:bg-mac-selection aria-selected:text-white"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(s)}
                >
                  {s.name}
                  {s.kind === 'external' ? ' ↗' : ''} {'   '}
                  {s.url}
                </button>
              ))
            : t('No matching bookmarks', '找不到符合的書籤')}
        </div>
      )}
    </div>
  )
}

export function Browser({ ref }: { ref: Ref<() => void> }) {
  const { current, back, forward, visit, revision } = useNavigation<Site>(docs)
  useImperativeHandle(ref, () => () => visit(docs), [visit])
  function openSite(site: Site) {
    visit(site)
    if (site.kind === 'external')
      window.open(site.url, '_blank', 'noopener,noreferrer')
  }
  const reload = () => openSite(current)
  return (
    <div className="flex h-full flex-col">
      <div className="z-10 flex shrink-0 items-center gap-1 bg-[#eeedf0] px-2 pt-1 pb-2 text-xs text-[#48484b] [&_svg]:size-[17px] [&>a]:rounded-md [&>a]:p-1.5 [&>a:hover]:bg-black/5 [&>button]:rounded-md [&>button]:p-1.5 [&>button:disabled]:opacity-30 [&>button:enabled:hover]:bg-black/5">
        <button title={t('Back', '上一頁')} disabled={!back} onClick={back}>
          <ChevronLeft />
        </button>
        <button
          title={t('Forward', '下一頁')}
          disabled={!forward}
          onClick={forward}
        >
          <ChevronRight />
        </button>
        <AddressBar key={revision} site={current} visit={openSite} />
        <button title={t('Reload', '重新整理')} onClick={reload}>
          <RotateCw />
        </button>
        <a
          title={externalLabel}
          href={current.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink />
        </a>
      </div>
      <div className="page relative grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden">
        {current.kind === 'external' ? (
          <a
            className="group grid justify-items-center gap-3"
            aria-label={current.name}
            href={current.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              className="size-[84px] rounded-[21px] bg-white p-[15px] shadow-lg group-hover:-translate-y-1"
              src={current.icon}
              alt=""
            />
            {current.name} ↗
          </a>
        ) : (
          <EmbeddedPage key={revision} site={current} reload={reload} />
        )}
      </div>
    </div>
  )
}

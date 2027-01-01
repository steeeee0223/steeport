import {
  type ReactElement,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { createRoot } from 'react-dom/client'

import { Browser } from '@/features/desktop/apps/browser'
import { Finder } from '@/features/desktop/apps/finder'
import { Mines } from '@/features/desktop/apps/mines'
import { Notes, Welcome } from '@/features/desktop/apps/notes'
import { Settings } from '@/features/desktop/apps/settings'
import { type Film, TV } from '@/features/desktop/apps/tv'
import { isTablet, tabletMode } from '@/features/desktop/device'
import { Launchpad } from '@/features/desktop/launchpad'
import {
  saveWallpaper,
  savedWallpaper,
  shouldSkipWelcome,
  strings,
} from '@/features/desktop/preferences'
import { type AppId, type WindowId } from '@/features/desktop/registry'
import { Shell } from '@/features/desktop/shell'
import { AppWindow, type Windows } from '@/features/desktop/window'

const Calendar = lazy(() => import('@/features/desktop/apps/calendar'))
const Maps = lazy(() => import('@/features/desktop/apps/maps'))

function exit() {
  if (parent === window) location.assign('./')
  else parent.postMessage('leave-desktop', location.origin)
}

function subscribeDevice(update: () => void) {
  tabletMode.addEventListener('change', update)
  return () => tabletMode.removeEventListener('change', update)
}

function Desktop() {
  const tablet = useSyncExternalStore(subscribeDevice, isTablet)
  const host = useRef<HTMLDivElement>(null)
  const windows = useRef<Windows>(new Map())
  const docs = useRef<(() => void) | null>(null)
  const [running, setRunning] = useState<WindowId[]>(() =>
    tablet ? [] : [shouldSkipWelcome() ? 'projects' : 'welcome'],
  )
  const [playback, setPlayback] = useState<{ film: Film; id: number }>()
  const [active, setActive] = useState<WindowId>()
  const [launch, setLaunch] = useState(false)
  const tabletApp = tablet && !launch ? active : undefined
  const home = tablet && !tabletApp
  const [wallpaper, setWallpaper] = useState(savedWallpaper)

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (launch) setLaunch(false)
      else if (window !== parent) exit()
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [launch])

  const open = useCallback((id: AppId) => {
    if (id === 'launch') {
      setLaunch((visible) => !visible)
      return
    }
    setLaunch(false)
    const box = windows.current.get(id)
    if (!box) {
      setRunning((ids) => (ids.includes(id) ? ids : [...ids, id]))
      return
    }
    if (box.min) {
      box.show()
      box.restore()
    }
    box.focus()
    setActive(id)
  }, [])
  const close = useCallback((id: WindowId) => {
    if (id === 'tv') setPlayback(undefined)
    setRunning((ids) => ids.filter((other) => other !== id))
    setActive((current) => (current === id ? undefined : current))
  }, [])

  const appWindows = useMemo(() => {
    function playFilm(film: Film) {
      setPlayback((previous) => ({ film, id: (previous?.id ?? 0) + 1 }))
      open('tv')
    }
    function content(id: WindowId): ReactElement {
      switch (id) {
        case 'welcome':
          return (
            <Welcome
              explore={() => {
                close(id)
                open('projects')
              }}
            />
          )
        case 'notes':
          return <Notes open={open} />
        case 'calendar':
          return <Calendar />
        case 'maps':
          return <Maps playFilm={playFilm} />
        case 'tv':
          return (
            <TV
              key={playback?.id}
              initialFilm={playback?.film}
              open={open}
              hidden={launch || (tablet && tabletApp !== 'tv')}
            />
          )
        case 'mines':
          return <Mines />
        case 'monitor':
          return (
            <iframe
              className="size-full"
              title={strings.fieldMonitor}
              src="./monitor.html"
            />
          )
        case 'play':
          return (
            <iframe
              className="size-full"
              title="Notion Kit"
              src="./table.html"
            />
          )
        case 'settings':
          return (
            <Settings
              wallpaper={wallpaper}
              onWallpaper={(item) => {
                setWallpaper(item)
                saveWallpaper(item)
              }}
            />
          )
        case 'browser':
          return <Browser ref={docs} />
        case 'projects':
          return (
            <Finder
              playFilm={playFilm}
              open={(target) => {
                open(target)
                if (target === 'browser') docs.current?.()
              }}
            />
          )
      }
    }
    return running.map((id) => (
      <AppWindow
        key={id}
        id={id}
        host={host}
        tabletHidden={tablet && tabletApp !== id}
        windows={windows}
        focus={setActive}
        close={() => close(id)}
      >
        {content(id)}
      </AppWindow>
    ))
  }, [running, open, close, launch, wallpaper, playback, tablet, tabletApp])

  function focused() {
    return active && windows.current.get(active)
  }
  return (
    <div
      data-wallpaper={wallpaper.id}
      className="h-dvh bg-cover bg-center bg-no-repeat data-[wallpaper=coffee]:bg-[url('/mac/coffee.svg')] data-[wallpaper=leo]:bg-[url('/mac/leo.svg')] portrait:data-[wallpaper=coffee]:bg-[position:24%_center]"
    >
      <Shell
        tablet={tablet}
        home={home}
        goHome={() => setActive(undefined)}
        active={active}
        running={running}
        launch={launch}
        open={open}
        exit={exit}
        close={() => {
          if (active) close(active)
        }}
        minimize={() => focused()?.minimize()}
        zoom={() => {
          const box = focused()
          if (box?.max) box.restore()
          else box?.maximize()
        }}
      />
      <div
        ref={host}
        data-tablet={tablet || undefined}
        className="isolate inert:invisible"
        inert={launch && !tablet}
      />
      {appWindows}
      {!tablet && launch && (
        <Launchpad open={open} close={() => setLaunch(false)} />
      )}
    </div>
  )
}

export function startDesktop() {
  createRoot(document.getElementById('shell')!).render(<Desktop />)
}

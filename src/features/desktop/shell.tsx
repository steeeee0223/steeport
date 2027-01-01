import { Coffee, Globe, LogOut, Wifi, WifiOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Dock, DockItem } from '@/features/desktop/cupertino/dock'
import {
  Menubar,
  MenubarContent,
  MenubarExtra,
  MenubarExtras,
  MenubarGroup,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarTrigger,
} from '@/features/desktop/cupertino/menubar'
import { cn } from '@/features/desktop/cupertino/utils'
import {
  language,
  languages,
  strings,
  switchLanguage,
} from '@/features/desktop/preferences'
import { type AppId, type OpenApp, apps } from '@/features/desktop/registry'

const dockApps = apps.filter((app) => app.id !== 'welcome')

interface BatteryManager extends EventTarget {
  charging: boolean
  level: number
}

interface Power {
  charging: boolean
  percent?: number
}

function batteryStatus(power?: Power) {
  if (!power) return strings.batteryUnavailable
  if (!power.charging) return strings.notCharging
  if (power.percent === 100) return strings.fullyCharged
  return strings.charging
}

function DeviceStatus() {
  const [online, setOnline] = useState(navigator.onLine)
  const [power, setPower] = useState<Power>()
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const updateNetwork = () => setOnline(navigator.onLine)
    window.addEventListener('online', updateNetwork, { signal })
    window.addEventListener('offline', updateNetwork, { signal })
    if (window !== parent) {
      window.addEventListener(
        'message',
        (event: MessageEvent<unknown>) => {
          if (
            event.origin !== location.origin ||
            event.source !== parent ||
            typeof event.data !== 'object' ||
            event.data === null ||
            !('type' in event.data) ||
            event.data.type !== 'cafe-power' ||
            !('pluggedIn' in event.data) ||
            typeof event.data.pluggedIn !== 'boolean'
          )
            return
          setPower({ charging: event.data.pluggedIn })
        },
        { signal },
      )
      parent.postMessage('desktop-ready', location.origin)
      return () => controller.abort()
    }
    const device = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManager>
    }
    void device
      .getBattery?.()
      .then((battery) => {
        if (signal.aborted) return
        const update = () =>
          setPower({
            charging: battery.charging,
            percent: Math.round(battery.level * 100),
          })
        update()
        battery.addEventListener('chargingchange', update, { signal })
        battery.addEventListener('levelchange', update, { signal })
      })
      .catch(() => {
        /* Battery access may be blocked by the browser. */
      })
    return () => controller.abort()
  }, [])
  const network = online ? strings.online : strings.offline
  const status = batteryStatus(power)
  const charge =
    power?.percent !== undefined ? status + ' · ' + power.percent + '%' : status
  return (
    <>
      <MenubarMenu>
        <MenubarTrigger
          className="gap-1 px-1.5 whitespace-nowrap"
          aria-label={charge}
        >
          <svg
            aria-hidden
            className="size-auto"
            width="26"
            height="13"
            viewBox="0 0 26 13"
            fill="currentColor"
          >
            <rect
              x=".5"
              y="1"
              width="22"
              height="11"
              rx="2.6"
              fill="none"
              stroke="currentColor"
              opacity=".5"
            />
            <path d="M24 4.4a2.4 2.4 0 0 1 0 4.2Z" opacity=".6" />
            {power?.charging ? (
              <path d="M13.8 1.5 7 7h4l-1.6 4.5 6.8-6h-4Z" />
            ) : (
              power && (
                <rect
                  x="2"
                  y="2.5"
                  width={(19 * (power.percent ?? 35)) / 100}
                  height="8"
                  rx="1.4"
                />
              )
            )}
          </svg>
        </MenubarTrigger>
        <MenubarContent align="end">
          <MenubarLabel>{charge}</MenubarLabel>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger className="px-1.5" aria-label={network}>
          {online ? <Wifi aria-hidden /> : <WifiOff aria-hidden />}
        </MenubarTrigger>
        <MenubarContent align="end">
          <MenubarLabel>{network}</MenubarLabel>
        </MenubarContent>
      </MenubarMenu>
    </>
  )
}

function LanguageMenu() {
  return (
    <MenubarMenu>
      <MenubarTrigger aria-label={strings.language}>
        <Globe aria-hidden />
      </MenubarTrigger>
      <MenubarContent align="end">
        <MenubarRadioGroup value={language.id}>
          {languages.map((option) => (
            <MenubarRadioItem
              key={option.id}
              value={option.id}
              lang={option.lang}
              onClick={() => switchLanguage(option)}
            >
              {option.name}
            </MenubarRadioItem>
          ))}
        </MenubarRadioGroup>
      </MenubarContent>
    </MenubarMenu>
  )
}

function currentTime() {
  return new Date().toLocaleTimeString(language.locale, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function Clock({ tablet = false }: { tablet?: boolean }) {
  const [time, setTime] = useState(currentTime)
  useEffect(() => {
    const timer = setInterval(() => setTime(currentTime()), 10000)
    return () => clearInterval(timer)
  }, [])
  return (
    <time
      className={
        tablet ? 'px-3 font-semibold' : 'hidden px-2 min-[740px]:block'
      }
    >
      {time}
    </time>
  )
}

interface ShellProps {
  tablet: boolean
  home: boolean
  goHome: () => void
  active?: AppId
  running: readonly AppId[]
  open: OpenApp
  close: () => void
  minimize: () => void
  zoom: () => void
  exit: () => void
  launch: boolean
}
function HomeIndicator({ goHome }: { goHome: () => void }) {
  const start = useRef<number | undefined>(undefined)
  return (
    <button
      aria-label={strings.homeScreen}
      className="fixed inset-x-0 bottom-0 z-30 flex h-[26px] w-full touch-none items-center justify-center bg-black/80"
      onClick={goHome}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        start.current = event.clientY
      }}
      onPointerMove={(event) => {
        if (start.current !== undefined && start.current - event.clientY > 22) {
          start.current = undefined
          goHome()
        }
      }}
      onLostPointerCapture={() => {
        start.current = undefined
      }}
    >
      <span className="h-1.5 w-32 rounded-full bg-white" />
    </button>
  )
}

function TabletShell({ home, goHome, running, open, exit }: ShellProps) {
  return (
    <>
      <header className="relative z-10 bg-slate-950/70 backdrop-blur-lg">
        <Menubar>
          <Clock tablet />
          <MenubarExtras>
            <LanguageMenu />
            <MenubarExtra onClick={exit} aria-label={strings.backToCafe}>
              <LogOut aria-hidden />
            </MenubarExtra>
            <DeviceStatus />
          </MenubarExtras>
        </Menubar>
      </header>
      {home ? (
        <>
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[6px]" />
          <main className="absolute inset-x-6 top-[10%] bottom-[20%] grid grid-cols-4 place-items-center text-white">
            {apps.map(
              ({ id, name, icon }) =>
                id !== 'launch' && (
                  <button
                    key={id}
                    onClick={() => open(id)}
                    className="flex w-full flex-col items-center gap-1 text-[15px] font-semibold text-shadow-[0_1px_4px_#000] active:scale-95"
                  >
                    <img
                      src={icon}
                      alt=""
                      className="size-[14vh]"
                      draggable={false}
                    />
                    <span className="max-w-full truncate">{name}</span>
                  </button>
                ),
            )}
          </main>
          <nav className="fixed bottom-2 left-1/2 flex -translate-x-1/2 gap-5 rounded-[24px] border border-white/30 bg-white/25 px-5 py-2 shadow-lg backdrop-blur-xl">
            {apps.map(
              ({ id, name, icon }) =>
                ['projects', 'browser', 'notes', 'tv', 'settings'].includes(
                  id,
                ) && (
                  <button
                    key={id}
                    onClick={() => open(id)}
                    aria-label={name}
                    className="relative size-16 active:scale-95"
                  >
                    <img src={icon} alt="" draggable={false} />
                    {running.includes(id) && (
                      <span className="absolute -bottom-1 left-1/2 size-1 rounded-full bg-white" />
                    )}
                  </button>
                ),
            )}
          </nav>
        </>
      ) : (
        <HomeIndicator goHome={goHome} />
      )}
    </>
  )
}

export function Shell(props: ShellProps) {
  return props.tablet ? <TabletShell {...props} /> : <MacShell {...props} />
}

function MacShell({
  active,
  running,
  open,
  close,
  minimize,
  zoom,
  exit,
  launch,
}: ShellProps) {
  const app = apps.find((a) => a.id === active)
  const launcher = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const button = launcher.current
    if (launch) return () => button?.focus()
  }, [launch])
  const [width, setWidth] = useState(innerWidth)
  useEffect(() => {
    const resize = () => setWidth(innerWidth)
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const size = Math.min(44, Math.floor((width - 44) / dockApps.length))
  return (
    <>
      <header
        className={cn(
          'relative z-10 bg-[#142c27a8] backdrop-blur-[18px] select-none',
          launch && 'invisible',
        )}
      >
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger aria-label="Steve">
              <Coffee />
            </MenubarTrigger>
            <MenubarContent>
              <MenubarGroup>
                <MenubarItem onClick={() => open('welcome')}>
                  {strings.welcomeNote}
                </MenubarItem>
                <MenubarItem onClick={() => open('projects')}>
                  {strings.sideProjects}
                </MenubarItem>
                <MenubarItem onClick={exit}>{strings.backToCafe}</MenubarItem>
              </MenubarGroup>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger app className="min-w-0">
              <span className="truncate">{app?.name ?? 'Steve'}</span>
            </MenubarTrigger>
            <MenubarContent>
              <MenubarGroup>
                {app && (
                  <MenubarItem onClick={close}>
                    {strings.closeApp(app.name)}
                  </MenubarItem>
                )}
                <MenubarItem onClick={() => open('launch')}>
                  Launchpad
                </MenubarItem>
              </MenubarGroup>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>{strings.apps}</MenubarTrigger>
            <MenubarContent>
              <MenubarGroup>
                {apps.map((a) => (
                  <MenubarItem key={a.id} onClick={() => open(a.id)}>
                    <img width="18" alt="" src={a.icon} />
                    {a.name}
                  </MenubarItem>
                ))}
              </MenubarGroup>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger className="hidden sm:flex">
              {strings.window}
            </MenubarTrigger>
            <MenubarContent>
              <MenubarGroup>
                <MenubarItem disabled={!app} onClick={minimize}>
                  {strings.minimize}
                </MenubarItem>
                <MenubarItem disabled={!app} onClick={zoom}>
                  {strings.zoom}
                </MenubarItem>
                {apps
                  .filter((a) => running.includes(a.id))
                  .map((a) => (
                    <MenubarItem key={a.id} onClick={() => open(a.id)}>
                      {a.name}
                    </MenubarItem>
                  ))}
              </MenubarGroup>
            </MenubarContent>
          </MenubarMenu>
          <MenubarExtras>
            <LanguageMenu />
            <MenubarExtra onClick={exit} aria-label={strings.backToCafe}>
              <LogOut className="hidden max-[480px]:block" aria-hidden />
              <span className="max-[480px]:hidden">{strings.backToCafe}</span>
            </MenubarExtra>
            <DeviceStatus />
            <Clock />
          </MenubarExtras>
        </Menubar>
      </header>
      <nav className="fixed bottom-[5px] left-1/2 z-30 -translate-x-1/2 select-none">
        <Dock
          className="group"
          size={size}
          magnification={
            width > 600 &&
            !matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 58
              : undefined
          }
        >
          {dockApps.map(({ id, name, icon }) => (
            <DockItem
              key={id}
              ref={id === 'launch' ? launcher : undefined}
              label={name}
              title={name}
              onClick={() => open(id)}
              aria-expanded={id === 'launch' ? launch : undefined}
              running={running.includes(id)}
            >
              <img
                className="pointer-events-none origin-bottom [transform:var(--dock-transform,translateX(0)_scale(1))] transition-transform duration-120 group-hover:duration-65"
                alt=""
                draggable={false}
                src={icon}
              />
            </DockItem>
          ))}
        </Dock>
      </nav>
    </>
  )
}

import { Coffee, LogOut, Wifi, WifiOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Dock, DockItem } from './cupertino/dock'
import {
  Menubar,
  MenubarContent,
  MenubarExtra,
  MenubarExtras,
  MenubarGroup,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarTrigger,
} from './cupertino/menubar'
import { cn } from './cupertino/utils'
import { switchLanguage, t } from './preferences'
import { type AppId, type OpenApp, apps } from './registry'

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
  if (!power) return t('Battery status unavailable', '無法取得電池狀態')
  if (!power.charging) return t('Not charging', '未充電')
  if (power.percent === 100) return t('Fully charged', '已充飽電')
  return t('Charging', '充電中')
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
  const network = online
    ? t('Network connected', '網路已連線')
    : t('Offline', '網路已離線')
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

function currentTime() {
  return new Date().toLocaleTimeString(t('en-US', 'zh-TW'), {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function Clock() {
  const [time, setTime] = useState(currentTime)
  useEffect(() => {
    const timer = setInterval(() => setTime(currentTime()), 10000)
    return () => clearInterval(timer)
  }, [])
  return <time className="hidden px-2 min-[740px]:block">{time}</time>
}

interface ShellProps {
  active?: AppId
  running: readonly AppId[]
  open: OpenApp
  close: () => void
  minimize: () => void
  zoom: () => void
  exit: () => void
  launch: boolean
}
export function Shell({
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
          'relative z-10 bg-[#142c27a8] backdrop-blur-[18px] max-[540px]:[&_[data-slot=menubar-extra]]:px-1! max-[540px]:[&_[data-slot=menubar-trigger]]:px-1! max-[540px]:[&_button]:text-[11px]! max-[540px]:[&_button]:whitespace-nowrap',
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
                  {t('Welcome note', '歡迎筆記')}
                </MenubarItem>
                <MenubarItem onClick={() => open('projects')}>
                  {t('Side projects', '個人專案')}
                </MenubarItem>
                <MenubarItem onClick={exit}>
                  {t('Back to café', '回咖啡廳')}
                </MenubarItem>
              </MenubarGroup>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger app>{app?.name ?? 'Steve'}</MenubarTrigger>
            <MenubarContent>
              <MenubarGroup>
                {app && (
                  <MenubarItem onClick={close}>
                    {t('Close', '關閉')} {app.name}
                  </MenubarItem>
                )}
                <MenubarItem onClick={() => open('launch')}>
                  Launchpad
                </MenubarItem>
              </MenubarGroup>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>{t('Apps', '應用程式')}</MenubarTrigger>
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
              {t('Window', '視窗')}
            </MenubarTrigger>
            <MenubarContent>
              <MenubarGroup>
                <MenubarItem disabled={!app} onClick={minimize}>
                  {t('Minimize', '縮到最小')}
                </MenubarItem>
                <MenubarItem disabled={!app} onClick={zoom}>
                  {t('Zoom', '縮放')}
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
            <MenubarExtra onClick={switchLanguage}>
              {t('繁中', 'English')}
            </MenubarExtra>
            <MenubarExtra
              onClick={exit}
              aria-label={t('Back to café', '回咖啡廳')}
            >
              <LogOut className="hidden max-[480px]:block" aria-hidden />
              <span className="max-[480px]:hidden">
                {t('Back to café', '回咖啡廳')}
              </span>
            </MenubarExtra>
            <DeviceStatus />
            <Clock />
          </MenubarExtras>
        </Menubar>
      </header>
      <nav className="fixed bottom-[5px] left-1/2 z-30 -translate-x-1/2">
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

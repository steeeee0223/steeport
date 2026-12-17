import {
  Battery,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Coffee,
  LogOut,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { useEffect, useState } from 'react'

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
import { t } from './projects'

export const apps = [
  { id: 'projects', name: t('Projects', '專案'), icon: 'Finder' },
  { id: 'browser', name: t('Browser', '瀏覽器'), icon: 'Safari' },
  { id: 'notes', name: t('Notes', '備忘錄'), icon: 'Notes' },
  { id: 'play', name: t('Playground', '實驗室'), icon: 'Grapher' },
  { id: 'tv', name: 'TV', icon: 'TV' },
  { id: 'mines', name: t('Minesweeper', '踩地雷'), icon: 'Games' },
  { id: 'launch', name: 'Launchpad', icon: 'Apps' },
  { id: 'welcome', name: t('Welcome', '歡迎'), icon: 'Tips' },
]
const dockApps = apps.filter((app) => app.id !== 'welcome')

interface BatteryManager extends EventTarget {
  charging: boolean
  level: number
}

interface Power {
  charging: boolean
  percent: number
}

function batteryDisplay(power?: Power) {
  if (!power)
    return {
      status: t('Battery status unavailable', '無法取得電池狀態'),
      icon: Battery,
    }
  if (power.charging) {
    if (power.percent === 100)
      return { status: t('Fully charged', '已充飽電'), icon: BatteryFull }
    return { status: t('Charging', '充電中'), icon: BatteryCharging }
  }
  const icon =
    power.percent <= 20
      ? BatteryLow
      : power.percent < 70
        ? BatteryMedium
        : BatteryFull
  return { status: t('Not charging', '未充電'), icon }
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
  const { status, icon: PowerIcon } = batteryDisplay(power)
  const charge = power ? status + ' · ' + power.percent + '%' : status
  return (
    <>
      <MenubarMenu>
        <MenubarTrigger
          className="gap-1 whitespace-nowrap px-1.5"
          aria-label={charge}
        >
          <PowerIcon className="size-5" aria-hidden />
          <span className="text-xs" aria-live="polite">
            {power ? status : t('Unknown', '狀態未知')}
          </span>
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

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10000)
    return () => clearInterval(timer)
  }, [])
  return (
    <time className="hidden min-[740px]:block px-2">
      {now.toLocaleTimeString(t('en-US', 'zh-TW'), {
        hour: 'numeric',
        minute: '2-digit',
      })}
    </time>
  )
}

interface ShellProps {
  active?: string
  running: string[]
  open: (id: string) => void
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
  const [width, setWidth] = useState(innerWidth)
  useEffect(() => {
    const resize = () => setWidth(innerWidth)
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const size = Math.min(44, Math.floor((width - 44) / dockApps.length))
  return (
    <>
      <header>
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
                    <img width="18" alt="" src={'./mac/' + a.icon + '.png'} />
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
            <MenubarExtra
              onClick={() => {
                localStorage.setItem('mac.lang', t('zh', 'en'))
                location.reload()
              }}
            >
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
      <nav>
        <Dock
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
              label={name}
              title={name}
              data-app={id}
              aria-expanded={id === 'launch' ? launch : undefined}
              running={running.includes(id)}
            >
              <img alt="" draggable={false} src={'./mac/' + icon + '.png'} />
            </DockItem>
          ))}
        </Dock>
      </nav>
    </>
  )
}

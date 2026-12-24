import { Tabs } from '@base-ui/react/tabs'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import {
  MapControlGroup,
  MapControls,
  type MapRef,
  MapViewModeToggle,
  MapZoomIn,
  MapZoomOut,
} from '@notion-kit/map'
import { Button, Separator, TooltipProvider } from '@notion-kit/ui/primitives'
import { Antenna, LocateFixed, RadioTower } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

import '@/features/desktop/apps/field-monitor.css'
import { MonitorOverlay, icons } from '@/features/desktop/apps/monitor-overlay'
import {
  type Contact,
  jamRadius,
  scan,
  sweepPeriod,
} from '@/features/desktop/apps/monitor-tracks'
import { strings as s } from '@/features/desktop/preferences'
import { taipei } from '@/features/map/night'
import { NightMap } from '@/features/map/night-map'

const button =
  'cursor-pointer rounded-md px-2 py-1 hover:bg-white/10 aria-pressed:bg-cyan-300 aria-pressed:text-slate-950 disabled:cursor-default disabled:opacity-60'

function speed(t: Contact) {
  return t.speed.toFixed(1) + ' km/h'
}
function heading(t: Contact) {
  return String(Math.round(t.heading) % 360).padStart(3, '0') + '°'
}
function Details({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="my-2 space-y-1">
      {rows.map(([label, value]) => (
        <div key={label} className="flex flex-wrap justify-between gap-x-1">
          <dt className="text-slate-400">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
function centerRadar(map: MapRef) {
  const { clientWidth: w, clientHeight: h } = map.getContainer()
  map.jumpTo({
    center: taipei.center,
    bearing: 0,
    pitch: 0,
    zoom: Math.log2(Math.max(100, Math.min(w, h - 70)) * 35),
  })
}

const signalLabels = {
  outside: { status: s.beyondJam, action: s.jam },
  tracking: { status: s.tracking, action: s.jam },
  jammed: { status: s.jammed, action: s.stopJam },
  lost: { status: s.jammed + ' · ' + s.linkLost, action: s.stopJam },
}
type Signal = keyof typeof signalLabels

function useTracking(targets: Contact[], seconds: number) {
  const [selected, select] = useState<string>()
  const [jamStart, setJamStart] = useState<number | null>(null)
  const active = targets.find((t) => t.id === selected)
  if (selected !== active?.id) select(undefined)
  const reachable = active !== undefined && active.distance <= jamRadius
  if (!reachable && jamStart !== null) setJamStart(null)
  const elapsed = jamStart === null ? null : seconds - jamStart
  let signal: Signal = reachable ? 'tracking' : 'outside'
  if (elapsed !== null) signal = elapsed >= 0.95 ? 'lost' : 'jammed'
  function pick(id: string) {
    if (id === selected) return
    select(id)
    setJamStart(null)
  }
  const toggleJam = () => setJamStart(jamStart === null ? seconds : null)
  return { active, signal, elapsed, pick, toggleJam }
}

function MonitorMap({
  map,
  setMap,
}: {
  map: MapRef | null
  setMap: (map: MapRef | null) => void
}) {
  const [locationFailed, setLocationFailed] = useState(false)
  function locate() {
    setLocationFailed(false)
    if (!navigator.geolocation) {
      setLocationFailed(true)
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        map?.flyTo({
          center: [coords.longitude, coords.latitude],
          zoom: 14,
          duration: 1000,
        })
      },
      () => setLocationFailed(true),
      { timeout: 10000 },
    )
  }
  return (
    <>
      {' '}
      <NightMap ref={setMap} restrictToTaiwan={false}>
        <MapControls>
          <MapControlGroup className="bg-white text-slate-800">
            <MapZoomIn />
            <MapZoomOut />
            <Separator />
            <Button
              className="size-6"
              variant="hint"
              aria-label={s.locateMe}
              title={s.locateMe}
              onClick={locate}
            >
              <LocateFixed size={16} />
            </Button>
            <MapViewModeToggle pitch={48} bearing={-25} />
            <Button
              className="size-6"
              variant="hint"
              aria-label={s.returnToRadar}
              title={s.returnToRadar}
              onClick={() => {
                if (map) centerRadar(map)
                setLocationFailed(false)
              }}
            >
              <RadioTower size={16} />
            </Button>
          </MapControlGroup>
        </MapControls>
      </NightMap>
      {locationFailed && (
        <span
          role="alert"
          className="absolute top-2 left-2 rounded bg-slate-950 p-2"
        >
          {s.locationError}
        </span>
      )}
    </>
  )
}
function TargetDetails({
  active,
  signal,
  toggleJam,
}: {
  active?: Contact
  signal: Signal
  toggleJam: () => void
}) {
  if (!active)
    return (
      <span className="p-3 text-slate-400 max-sm:w-1/2">{s.selectTarget}</span>
    )
  const { status, action } = signalLabels[signal]
  return (
    <div className="max-h-[60%] shrink-0 overflow-auto border-t border-white/10 bg-slate-900 p-3 max-sm:max-h-full max-sm:w-1/2">
      <div
        role="status"
        className={signal === 'lost' ? 'text-red-300' : 'text-amber-200'}
      >
        {active.id} · {status}
      </div>
      <Details
        rows={[
          [s.speed, speed(active)],
          [s.heading, heading(active)],
          [s.latitude, active.latitude.toFixed(5) + '°'],
          [s.longitude, active.longitude.toFixed(5) + '°'],
          [s.altitude, active.altitude + ' m'],
        ]}
      />
      <button
        disabled={signal === 'outside'}
        className={button + ' w-full border border-amber-300/60 text-amber-300'}
        onClick={toggleJam}
      >
        {action} · {jamRadius} m
      </button>
    </div>
  )
}

function FieldMonitor() {
  const [map, setMap] = useState<MapRef | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [radius, setRadius] = useState(1000)
  const [tab, setTab] = useState<'targets' | 'devices'>('targets')
  useLayoutEffect(() => {
    if (!map) return
    const start = performance.now()
    const update = () => setSeconds((performance.now() - start) / 1000)
    const timer = setInterval(update, 40)
    map.on('move', update)
    centerRadar(map)
    const observer = new ResizeObserver(() => {
      map.resize()
    })
    observer.observe(map.getContainer())
    return () => {
      observer.disconnect()
      map.off('move', update)
      clearInterval(timer)
    }
  }, [map])
  const targets = scan(seconds, radius)
  const { active, signal, elapsed, pick, toggleJam } = useTracking(
    targets,
    seconds,
  )
  const jammed = elapsed !== null
  return (
    <main className="flex h-dvh min-h-72 flex-col bg-slate-950 font-mono text-xs text-slate-100">
      <header className="flex flex-wrap items-center gap-2 border-b border-white/15 p-2">
        <strong>{s.fieldMonitor}</strong>
        <span className="text-emerald-300">● {s.simulation}</span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <section className="relative min-h-0 flex-1 overflow-hidden">
          <MonitorMap map={map} setMap={setMap} />
          {map && (
            <MonitorOverlay
              map={map}
              targets={targets}
              active={active}
              radius={radius}
              seconds={seconds}
              elapsed={elapsed}
              lost={signal === 'lost'}
              showCoverage={tab === 'devices' || active !== undefined}
              pick={(id) => {
                setTab('targets')
                pick(id)
              }}
            />
          )}
        </section>
        <aside className="h-52 shrink-0 border-l border-white/10 sm:h-auto sm:w-64">
          <Tabs.Root
            className="flex h-full flex-col"
            value={tab}
            onValueChange={setTab}
          >
            <Tabs.List className="flex border-b border-white/10 px-2">
              {(['targets', 'devices'] as const).map((key) => (
                <Tabs.Tab
                  key={key}
                  value={key}
                  className="flex-1 cursor-pointer border-b-2 border-transparent py-2 text-slate-400 hover:text-white aria-selected:border-cyan-300 aria-selected:text-cyan-200"
                >
                  {s[key]}
                </Tabs.Tab>
              ))}
            </Tabs.List>
            <Tabs.Panel
              value="targets"
              className="flex min-h-0 flex-1 flex-col max-sm:flex-row"
            >
              <div className="min-h-0 flex-1 overflow-auto p-2">
                {targets.map((t) => {
                  const Icon = icons[t.kind]
                  return (
                    <button
                      key={t.id}
                      aria-pressed={active === t}
                      onClick={() => pick(t.id)}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-md border border-transparent p-2 text-left hover:bg-white/5 aria-pressed:border-amber-300/40 aria-pressed:bg-amber-300/10 aria-pressed:text-amber-200"
                    >
                      <Icon size={16} className="shrink-0" />
                      <span className="flex flex-1 flex-wrap justify-between gap-x-1 gap-y-1">
                        <span>
                          {t.id} {s[t.kind]}
                        </span>
                        <span>{Math.round(t.distance)} m</span>
                        <span className="flex w-full justify-between text-[11px] text-slate-400">
                          <span>{speed(t)}</span>
                          <span>{heading(t)}</span>
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
              <TargetDetails
                active={active}
                signal={signal}
                toggleJam={toggleJam}
              />
            </Tabs.Panel>
            <Tabs.Panel
              value="devices"
              className="overflow-auto p-3 max-sm:grid max-sm:grid-cols-2 max-sm:gap-3"
            >
              <section className="py-2 sm:border-b sm:border-white/10">
                <h2 className="flex items-center gap-2 font-semibold text-emerald-300">
                  <RadioTower size={16} />
                  {s.radar} 01
                </h2>
                <Details
                  rows={[
                    [s.status, s.scanning],
                    [s.sweepPeriod, sweepPeriod + ' s'],
                    [s.targets, String(targets.length)],
                  ]}
                />
                <span className="hidden text-slate-400 sm:block">
                  {s.coverageRadius}
                </span>
                <div
                  role="group"
                  aria-label={s.coverageRadius}
                  className="mt-2 flex gap-1 rounded-md bg-slate-900 p-0.5"
                >
                  {[500, 1000].map((r) => (
                    <button
                      key={r}
                      className={button + ' flex-1 px-1 whitespace-nowrap'}
                      aria-pressed={r === radius}
                      onClick={() => setRadius(r)}
                    >
                      {r} m
                    </button>
                  ))}
                </div>
              </section>
              <section className="py-2 sm:py-4">
                <h2 className="flex items-center gap-2 font-semibold text-amber-300">
                  <Antenna size={16} />
                  {s.jammer} 01
                </h2>
                <Details
                  rows={[
                    [s.status, jammed ? s.jammed : s.standby],
                    [s.coverageRadius, jamRadius + ' m'],
                    [s.targets, jammed && active ? active.id : '—'],
                  ]}
                />
              </section>
            </Tabs.Panel>
          </Tabs.Root>
        </aside>
      </div>
    </main>
  )
}
document.title = s.fieldMonitor
createRoot(document.querySelector('#root')!).render(
  <TooltipProvider>
    <FieldMonitor />
  </TooltipProvider>,
)

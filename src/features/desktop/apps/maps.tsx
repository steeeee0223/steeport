import {
  Map,
  MapControlGroup,
  MapControls,
  MapMarker,
  MapMarkerContent,
  MapMarkerLabel,
  type MapRef,
  MapRoute,
  type MapStyleOption,
  MapZoomIn,
  MapZoomOut,
} from '@notion-kit/map'
import { Button } from '@notion-kit/ui/primitives'
import { Bookmark, ChevronRight, Maximize, Play, Route } from 'lucide-react'
import { LngLatBounds, type Tile, setWorkerUrl } from 'maplibre-gl'
import mapWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import {
  Component,
  Fragment,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'
import { itineraries } from 'virtual:books'

import { cn } from '@/features/desktop/cupertino/utils'
import { strings } from '@/features/desktop/preferences'
import { films } from '@/features/desktop/projects'

// MapLibre normally resolves its worker next to its module. Vite emits it separately.
setWorkerUrl(mapWorker)

type Place = (typeof films)[number]
const bounds = new LngLatBounds()
for (const { location } of films) bounds.extend(location)
const fit = { padding: 60, duration: 0 }
const baseMap = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
} satisfies MapStyleOption

const mapOptions = {
  theme: 'light' as const,
  locale: { 'Map.Title': strings.maps },
  styles: { light: baseMap },
  fitBoundsOptions: fit,
  minZoom: 2,
  maxZoom: 18,
  dragRotate: false,
  pitchWithRotate: false,
  touchPitch: false,
  dragPan: { maxSpeed: 0 },
  attributionControl: { compact: true },
}

function MapToolbar({ onShowAll }: { onShowAll: () => void }) {
  return (
    <>
      <MapControls position="top-left">
        <MapControlGroup className="w-auto p-0.5">
          <Button
            variant="hint"
            size="xs"
            className="text-[#164f92]"
            onClick={onShowAll}
          >
            <Maximize size={14} aria-hidden />
            {strings.showAll}
          </Button>
        </MapControlGroup>
      </MapControls>
      <MapControls>
        <MapControlGroup>
          <MapZoomIn className="text-icon" />
          <MapZoomOut className="text-icon" />
        </MapControlGroup>
      </MapControls>
    </>
  )
}

function MapError({ retry }: { retry: () => void }) {
  return (
    <div
      role="status"
      className="absolute bottom-6 left-2 z-20 max-w-[75%] rounded-lg bg-white px-2 py-1 text-xs shadow"
    >
      {strings.mapError}{' '}
      <button className="p-1 text-mac-link" onClick={retry}>
        {strings.retry}
      </button>
    </div>
  )
}

class MapBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <MapError retry={() => this.setState({ failed: false })} />
    ) : (
      this.props.children
    )
  }
}

const trips = Object.values(itineraries).map(({ label, url, chapters }) => ({
  title: label,
  url,
  days: chapters,
}))
type Trip = (typeof trips)[number]
interface RouteSelection {
  trip: Trip
  date?: string
}

function tripDates({ trip, date }: RouteSelection) {
  return date
    ? [date]
    : trip.days.flatMap((day) => (day.date ? [day.date] : []))
}

function routeBounds(dates: string[]) {
  const area = new LngLatBounds()
  for (const date of dates)
    for (const point of routes[date] ?? []) area.extend(point)
  return area
}

function SavedTrip({
  trip,
  active,
  onSelect,
}: {
  trip: Trip
  active?: RouteSelection
  onSelect: (selection: RouteSelection) => void
}) {
  const item =
    'w-full rounded-lg px-2 py-2 text-left text-xs hover:bg-slate-50 aria-pressed:bg-blue-100 aria-pressed:text-blue-900'
  return (
    <li className="col-span-full rounded-xl border border-mac-separator bg-white shadow-xs">
      <details className="group/trip">
        <summary className="flex cursor-pointer list-none items-center gap-2 p-3 font-semibold">
          <Route className="size-4 text-[#295c9b]" aria-hidden />
          {trip.title}
          <ChevronRight
            className="ml-auto size-4 text-mac-label-secondary group-open/trip:rotate-90"
            aria-hidden
          />
        </summary>
        <div className="mx-2 mb-2 ml-5 grid gap-0.5 border-l border-mac-separator pl-2">
          <button
            className={cn(item, 'font-semibold')}
            aria-pressed={active?.trip === trip && !active.date}
            onClick={() => onSelect({ trip })}
          >
            {strings.overall}
          </button>
          {trip.days.map(({ date, title }) => (
            <button
              key={date}
              className={item}
              aria-pressed={active?.trip === trip && active.date === date}
              onClick={() => onSelect({ trip, date })}
            >
              <span className="mb-0.5 block font-semibold">
                {date?.slice(5).replace('-', ' / ')}
              </span>
              {title}
            </button>
          ))}
        </div>
      </details>
    </li>
  )
}

export default function Maps({
  playFilm,
}: {
  playFilm: (film: Place) => void
}) {
  const [selection, setSelection] = useState<Place | RouteSelection>()
  const route = selection && 'trip' in selection ? selection : undefined
  const selected = selection && 'location' in selection ? selection : undefined
  const dates = route ? tripDates(route) : []
  const [map, setMap] = useState<MapRef | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const overview = useRef(true)

  function select(place?: Place) {
    setSelection(place)
    if (place) map?.jumpTo({ center: place.location, zoom: place.zoom })
    else map?.fitBounds(bounds, fit)
    overview.current = !place
  }

  function selectRoute(route: RouteSelection) {
    setSelection(route)
    overview.current = false
    map?.fitBounds(routeBounds(tripDates(route)), fit)
  }

  useEffect(() => {
    if (!map) return
    map.touchZoomRotate.disableRotation()
    const subscriptions = [
      map.on('dragstart', () => {
        overview.current = false
      }),
      map.on('zoomstart', () => {
        overview.current = false
      }),
      map.on('resize', () => {
        if (overview.current) {
          map.fitBounds(bounds, fit)
          overview.current = true
        }
      }),
      map.on('error', () => setUnavailable(true)),
      map.on('sourcedata', ({ tile }: { tile?: Tile }) => {
        if (tile?.state === 'loaded') setUnavailable(false)
      }),
    ]
    return () => {
      for (const subscription of subscriptions) subscription.unsubscribe()
    }
  }, [map])

  return (
    <div className="flex h-full min-h-[420px] flex-col gap-2 bg-[#f7f9fb] p-2 font-sans text-sm text-mac-label @min-[620px]:min-h-[282px] @min-[620px]:flex-row">
      <section className="max-h-[45%] shrink-0 overflow-auto px-1 py-2 @min-[620px]:max-h-none @min-[620px]:w-[232px] @min-[620px]:p-2">
        <h2 className="mb-2 px-1 text-base font-semibold tracking-tight">
          {strings.savedPlaces}
        </h2>
        <ul className="grid grid-cols-2 gap-2 @min-[620px]:grid-cols-1">
          {films.map((place) => (
            <li
              key={place.file}
              className={cn(
                'relative flex flex-col rounded-xl border shadow-xs',
                selected === place
                  ? 'border-[#3473cb] bg-[#e5f0ff]'
                  : 'border-mac-separator bg-white hover:bg-[#f0f5fa]',
              )}
            >
              <button
                className="flex flex-1 items-start gap-2 rounded-xl p-2.5 pb-1.5 text-left after:absolute after:inset-0 @min-[620px]:p-3 @min-[620px]:pb-2"
                aria-pressed={selected === place}
                onClick={() => select(place)}
              >
                <Bookmark
                  className={cn(
                    'mt-0.5 size-4 shrink-0 text-[#295c9b]',
                    selected === place && 'fill-current',
                  )}
                  aria-hidden
                />
                <span className="font-semibold">
                  {place.place}
                  <span className="mt-1 block text-xs font-normal text-mac-label-secondary">
                    {place.region}
                  </span>
                </span>
              </button>
              <button
                className="relative ml-8 inline-flex min-h-9 items-center gap-1 self-start rounded-lg px-0.5 pb-1 font-medium text-[#185ba7] hover:underline @min-[620px]:ml-9"
                onClick={() => playFilm(place)}
              >
                {place.name} <Play size={15} aria-hidden />
              </button>
            </li>
          ))}
          {trips.map((trip) => (
            <SavedTrip
              key={trip.url}
              trip={trip}
              active={route}
              onSelect={selectRoute}
            />
          ))}
        </ul>
      </section>
      <div className="relative isolate min-h-[230px] min-w-0 flex-1 overflow-hidden rounded-xl border border-mac-separator">
        <div
          role="group"
          aria-label={strings.maps}
          className="size-full bg-[#deedf4]"
        >
          <MapBoundary>
            <Map ref={setMap} {...mapOptions} bounds={bounds}>
              {route ? (
                <RouteLayers dates={dates} />
              ) : (
                films.map((place) => (
                  <MapMarker
                    key={place.file}
                    longitude={place.location.lng}
                    latitude={place.location.lat}
                    subpixelPositioning
                    onClick={() => select(place)}
                  >
                    <MapMarkerContent className="size-4 rounded-full border-3 border-white bg-[#2563b3] shadow-md">
                      <MapMarkerLabel className="mb-2 text-sm">
                        <Button
                          variant={null}
                          className="rounded-full border-2 border-white bg-white px-3 py-1.5 font-semibold text-[#164f92] shadow-md hover:bg-[#185ba7] hover:text-white aria-pressed:bg-[#185ba7] aria-pressed:text-white"
                          aria-pressed={selected === place}
                        >
                          {place.city}
                        </Button>
                      </MapMarkerLabel>
                    </MapMarkerContent>
                  </MapMarker>
                ))
              )}
              <MapToolbar onShowAll={() => select()} />
            </Map>
            {unavailable && (
              <MapError retry={() => map?.setStyle(baseMap, { diff: false })} />
            )}
          </MapBoundary>
        </div>
      </div>
    </div>
  )
}

const routes: Record<string, [number, number][]> = {
  '2025-01-20': [
    [2.0785, 41.2974],
    [2.1701, 41.387],
    [2.1716, 41.3816],
    [2.1754, 41.38],
    [2.1762, 41.3839],
  ],
  '2025-01-21': [
    [2.1744, 41.4036],
    [2.156, 41.399],
    [2.1778, 41.3758],
    [2.1669, 41.3742],
  ],
  '2025-01-22': [
    [2.17, 41.383],
    [2.1527, 41.4145],
    [2.1739, 41.3856],
    [2.1753, 41.3876],
    [2.1806, 41.391],
    [2.192, 41.378],
  ],
  '2025-01-23': [
    [2.1619, 41.3954],
    [2.1649, 41.3916],
    [2.188, 41.389],
  ],
  '2025-01-24': [
    [2.1809, 41.3852],
    [2.149, 41.375],
    [2.153, 41.3684],
  ],
  '2025-01-25': [
    [2.14, 41.379],
    [-4.789, 37.888],
  ],
  '2025-01-26': [
    [-4.779, 37.879],
    [-5.974, 37.392],
    [-5.996, 37.376],
  ],
  '2025-01-27': [
    [-5.986, 37.377],
    [-5.993, 37.386],
    [-3.599, 37.177],
  ],
  '2025-01-28': [
    [-3.5881, 37.1761],
    [-3.596, 37.176],
    [-3.592, 37.181],
  ],
  '2025-01-29': [
    [-3.599, 37.176],
    [-3.69, 40.406],
    [-3.697, 40.422],
  ],
  '2025-01-30': [
    [-3.712, 40.423],
    [-3.718, 40.424],
    [-3.695, 40.419],
    [-3.688, 40.42],
    [-3.683, 40.415],
    [-3.688, 40.426],
  ],
  '2025-01-31': [
    [-3.714, 40.418],
    [-3.711, 40.418],
    [-3.709, 40.418],
    [-3.704, 40.417],
    [-3.707, 40.415],
  ],
  '2025-02-01': [
    [-3.71, 40.415],
    [-3.567, 40.494],
  ],
  '2026-03-27': [
    [16.57, 48.11],
    [19.06, 47.49],
  ],
  '2026-03-28': [
    [19.035, 47.502],
    [19.034, 47.501],
    [19.039, 47.496],
    [19.045, 47.499],
    [19.048, 47.504],
  ],
  '2026-03-29': [
    [19.083, 47.515],
    [19.077, 47.514],
    [19.061, 47.497],
    [19.06, 47.495],
    [19.046, 47.507],
    [19.044, 47.504],
  ],
  '2026-03-30': [
    [19.084, 47.501],
    [13.045, 47.813],
  ],
  '2026-03-31': [
    [13.045, 47.813],
    [13.017, 47.64],
    [12.992, 47.59],
    [12.974, 47.545],
    [13.04, 47.8],
  ],
  '2026-04-01': [
    [13.045, 47.813],
    [13.663, 47.568],
    [13.649, 47.562],
  ],
  '2026-04-02': [
    [13.649, 47.562],
    [13.72, 48.012],
    [16.377, 48.185],
  ],
  '2026-04-03': [
    [16.312, 48.185],
    [16.308, 48.178],
    [16.394, 48.207],
    [16.376, 48.205],
    [16.372, 48.2],
  ],
  '2026-04-04': [
    [16.36, 48.208],
    [16.359, 48.215],
    [16.376, 48.21],
    [16.373, 48.208],
    [16.367, 48.206],
    [16.369, 48.203],
  ],
  '2026-04-05': [
    [16.373, 48.208],
    [16.57, 48.11],
  ],
  '2025-10-03': [
    [135.244, 34.434],
    [135.7588, 34.9858],
  ],
  '2025-10-04': [
    [135.7727, 34.9671],
    [135.785, 34.9949],
  ],
  '2025-10-05': [
    [135.8077, 34.8893],
    [135.84, 34.689],
  ],
  '2025-10-06': [
    [135.6778, 35.0126],
    [135.5013, 34.6687],
  ],
  '2025-10-07': [
    [135.493, 34.7003],
    [135.4959, 34.7025],
  ],
  '2025-10-08': [
    [135.5013, 34.6686],
    [135.498, 34.673],
  ],
  '2025-10-09': [
    [135.499, 34.658],
    [135.4967, 34.6616],
    [135.5165, 34.6545],
    [135.5063, 34.6525],
  ],
  '2025-10-10': [
    [135.4325, 34.6654],
    [135.4302, 34.6684],
    [135.4322, 34.6687],
  ],
  '2025-10-11': [
    [135.526, 34.6852],
    [135.5262, 34.6873],
  ],
}
function RouteLayers({ dates }: { dates: string[] }) {
  const overall = dates.length > 1
  return (
    <>
      {dates.map((date, i) => {
        const points = routes[date]
        if (!points) return null
        return (
          <Fragment key={date}>
            <MapRoute
              coordinates={points}
              width={overall ? 4 : 5}
              color={overall && i % 2 ? '#9333ea' : '#2563eb'}
              opacity={0.9}
              interactive={false}
            />
            {points.map(([lng, lat], index) => (
              <MapMarker key={index} longitude={lng} latitude={lat}>
                <MapMarkerContent
                  className={cn(
                    'grid place-items-center rounded-full border-2 border-white bg-blue-700 text-sm font-bold text-white shadow-md',
                    overall ? 'size-3' : 'size-7',
                  )}
                >
                  {!overall && index + 1}
                </MapMarkerContent>
              </MapMarker>
            ))}
          </Fragment>
        )
      })}
    </>
  )
}

export function TravelMap({ date }: { date: string }) {
  const map = useRef<MapRef>(null)
  if (!routes[date]) return null
  const bounds = routeBounds([date])
  return (
    <div
      role="region"
      aria-label="每日路線圖"
      className="peer relative isolate my-4 h-[clamp(260px,42vh,420px)] overflow-hidden rounded-xl border border-mac-separator bg-[#deedf4] font-sans text-sm text-mac-label"
    >
      <MapBoundary>
        <Map {...mapOptions} ref={map} bounds={bounds} scrollZoom={false}>
          <RouteLayers dates={[date]} />
          <MapToolbar onShowAll={() => map.current?.fitBounds(bounds, fit)} />
        </Map>
      </MapBoundary>
    </div>
  )
}

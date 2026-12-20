import {
  Map,
  MapControlGroup,
  MapControls,
  MapMarker,
  MapMarkerContent,
  MapMarkerLabel,
  type MapRef,
  type MapStyleOption,
  MapZoomIn,
  MapZoomOut,
} from '@notion-kit/map'
import { Button } from '@notion-kit/ui/primitives'
import { ArrowUpRight, Bookmark, Maximize } from 'lucide-react'
import { LngLatBounds, type Tile, setWorkerUrl } from 'maplibre-gl'
import mapWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { Component, type ReactNode, useEffect, useRef, useState } from 'react'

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

// A failed WebGL context must leave the film links available.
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

export default function Maps() {
  const [map, setMap] = useState<MapRef | null>(null)
  const [selected, setSelected] = useState<Place>()
  const [unavailable, setUnavailable] = useState(false)
  const overview = useRef(true)

  function select(place?: Place) {
    setSelected(place)
    if (place) map?.jumpTo({ center: place.location, zoom: place.zoom })
    else map?.fitBounds(bounds, fit)
    overview.current = !place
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
      <section className="shrink-0 overflow-auto px-1 py-2 @min-[620px]:w-[232px] @min-[620px]:p-2">
        <div className="mb-3 flex items-center justify-between gap-1 px-1">
          <h2 className="text-base font-semibold tracking-tight">
            {strings.savedPlaces}
          </h2>
          <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs text-mac-label-secondary">
            {films.length}
          </span>
        </div>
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
              <a
                className="relative ml-8 inline-flex min-h-9 items-center gap-1 self-start rounded-lg px-0.5 pb-1 font-medium text-[#185ba7] hover:underline @min-[620px]:ml-9"
                href={'./films/' + place.file + '.mp4'}
                target="_blank"
                rel="noopener noreferrer"
              >
                {place.name} <ArrowUpRight size={15} aria-hidden />
              </a>
            </li>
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
            <Map
              ref={setMap}
              theme="light"
              locale={{ 'Map.Title': strings.maps }}
              styles={{ light: baseMap }}
              bounds={bounds}
              fitBoundsOptions={fit}
              minZoom={2}
              maxZoom={18}
              dragRotate={false}
              pitchWithRotate={false}
              touchPitch={false}
              dragPan={{ maxSpeed: 0 }}
              attributionControl={{ compact: false }}
            >
              {films.map((place) => (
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
              ))}
              <MapControls position="top-left">
                <MapControlGroup className="w-auto p-0.5">
                  <Button
                    variant="hint"
                    size="xs"
                    className="text-[#164f92]"
                    onClick={() => select()}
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

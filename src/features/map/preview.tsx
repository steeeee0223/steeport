import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import type { MapRef } from '@notion-kit/map'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

import { taipei } from '@/features/map/night'
import { NightMap } from '@/features/map/night-map'

function Preview() {
  const [map, setMap] = useState<MapRef | null>(null)
  const [markers, setMarkers] = useState(true)
  return (
    <main className="relative h-dvh bg-slate-950">
      <NightMap ref={setMap} />
      <nav className="absolute top-5 left-3 right-3 flex w-fit flex-wrap rounded-xl border border-white/20 bg-slate-950/85 p-1 font-mono text-sm text-white">
        {Object.entries({
          '台北 101': taipei,
          新竹市: {
            center: [120.9692, 24.8035] as [number, number],
            zoom: 15.6,
            pitch: 59,
            bearing: -32,
          },
          '2D': { pitch: 0, bearing: 0 },
          '3D': { pitch: 59 },
        }).map(([label, view]) => (
          <button
            className="rounded-lg px-2 sm:px-3 py-2 hover:bg-white/15"
            key={label}
            onClick={() => map?.easeTo(view)}
          >
            {label}
          </button>
        ))}
        <button
          className="rounded-lg px-2 sm:px-3 py-2 hover:bg-white/15"
          onClick={() =>
            map?.fitBounds(
              [
                [119.3, 21.85],
                [122.1, 25.35],
              ],
              { padding: 60, pitch: 0, bearing: 0, duration: 700 },
            )
          }
        >
          台灣
        </button>
        <button
          aria-pressed={markers}
          className="rounded-lg px-2 sm:px-3 py-2 hover:bg-white/15 aria-pressed:bg-sky-400/20"
          onClick={() => {
            if (!map?.getLayer('landmarks')) return
            map.setLayoutProperty(
              'landmarks',
              'visibility',
              markers ? 'none' : 'visible',
            )
            setMarkers(!markers)
          }}
        >
          標記
        </button>
        <a
          className="rounded-lg px-2 py-2 hover:bg-white/15 sm:px-3"
          href="?film=opening"
        >
          開場運鏡
        </a>
      </nav>
    </main>
  )
}
const App =
  new URLSearchParams(location.search).get('film') === 'opening'
    ? (await import('@/features/map/opening')).Opening
    : Preview

createRoot(document.getElementById('root')!).render(<App />)

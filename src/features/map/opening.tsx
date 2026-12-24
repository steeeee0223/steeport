import type { MapRef } from '@notion-kit/map'
import { useEffect, useState } from 'react'

import { ease } from '@/features/map/ease'
import { taipei } from '@/features/map/night'
import { NightMap } from '@/features/map/night-map'
import { Transition } from '@/features/map/transition'

const duration = 66
function shotTime(seconds: number) {
  return seconds < 6 ? seconds * 2 : seconds + 6
}

// Keep the destination in frame as the ground scale doubles at each zoom level.
function openingView(seconds: number, width: number, height: number) {
  const dive = ease(seconds / 8.6)
  const orbit = ease((seconds - 6) / 6)
  const offset = (1 - dive) * 2 ** (-9 * dive)
  const scale = Math.min(width / 1280, height / 720)
  return {
    center: [
      taipei.center[0] - 0.79 * offset,
      taipei.center[1] - 1.42 * offset,
    ] as [number, number],
    zoom: 6.55 + 8.58 * dive + Math.log2(scale) + 0.13 * orbit,
    pitch: 59 * ease((seconds - 3) / 6) - 16 * ease((seconds - 15) / 2.4),
    bearing:
      -57 * ease(seconds / 8) + 42 * orbit + 10 * ease((seconds - 12) / 5.4),
  }
}
function viewAt(time: number) {
  return openingView(time, window.innerWidth, window.innerHeight)
}
export function Opening() {
  const [map, setMap] = useState<MapRef | null>(null)
  const [time, setTime] = useState(0)
  const [running, setPlaying] = useState(false)
  const playing = running && time < duration
  const [ready, setReady] = useState(false)
  const [start] = useState(() => viewAt(0))
  useEffect(() => {
    if (!map) return
    // Canvas does not repaint automatically when web fonts finish loading.
    const fonts = Promise.all(
      [400, 600].map((weight) =>
        document.fonts.load(`${weight} 16px "IBM Plex Mono"`),
      ),
    )
    const tileWarmupTimes = [24, 16, 12, 8, 7, 6.3, 5.6, 5, 4.3, 3.7, 3, 2, 0]
    function next() {
      const time = tileWarmupTimes.shift()
      if (time === undefined) {
        void fonts.finally(() => setReady(true)).catch(console.error)
        return
      }
      map?.once('idle', next)
      map?.jumpTo(viewAt(time))
    }
    next()
    return () => {
      map.off('idle', next)
    }
  }, [map])
  const cameraTime = Math.min(shotTime(time), 24)
  useEffect(() => {
    if (!map || !ready) return
    const draw = () => map.jumpTo(viewAt(cameraTime))
    draw()
    window.addEventListener('resize', draw)
    return () => window.removeEventListener('resize', draw)
  }, [map, ready, cameraTime])
  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let frame: number
    function advance(now: number) {
      const dt = Math.max(0, now - last) / 1000
      last = now
      setTime((t) => Math.min(duration, t + dt))
      frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(frame)
  }, [playing])
  return (
    <main className="relative h-dvh bg-slate-950 text-white">
      {/* Keep credits above the radar until the engineering wipe begins. */}
      <div
        className="absolute inset-0 data-[wiping=true]:isolate"
        data-wiping={time >= 24}
      >
        <NightMap ref={setMap} shot={start} />
      </div>
      <Transition time={shotTime(time)} />
      {!ready && (
        <div
          role="status"
          className="absolute inset-0 grid place-items-center bg-slate-950 font-mono text-sm tracking-widest text-sky-200"
        >
          正在載入台灣與信義區圖資…
        </div>
      )}
      <nav className="absolute bottom-2 left-1/2 flex w-[min(92%,36rem)] -translate-x-1/2 items-center gap-4 rounded-xl border border-white/20 bg-slate-950/85 px-4 py-3 font-mono text-xs">
        <button
          className="shrink-0 hover:text-sky-300 disabled:text-slate-400"
          disabled={!ready}
          onClick={() => {
            if (time === duration) {
              setTime(0)
              setPlaying(true)
            } else setPlaying(!playing)
          }}
        >
          {!ready
            ? '載入中'
            : time === duration
              ? '重播'
              : playing
                ? '暫停'
                : '播放'}
        </button>
        <input
          className="min-w-0 flex-1 accent-sky-400"
          disabled={!ready}
          type="range"
          aria-label="運鏡時間"
          min={0}
          max={duration}
          step="any"
          value={time}
          onChange={(e) => {
            setPlaying(false)
            setTime(e.target.valueAsNumber)
          }}
        />
        <span>
          {time.toFixed(1)} / {duration}s
        </span>
        <a className="shrink-0 hover:text-sky-300" href="map.html">
          地圖
        </a>
      </nav>
    </main>
  )
}

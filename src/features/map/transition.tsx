import { useLayoutEffect, useRef } from 'react'

import { aircraft } from '@/features/map/aircraft'
import { ease } from '@/features/map/ease'
import { engineering } from '@/features/map/engineering'
import { demoLinks, linkCue, radar } from '@/features/map/radar'

const cyan = '#74e8ff',
  paper = '#ecf5fe',
  muted = '#93a9c4'
const bands = [
  [
    [165, 151],
    [435, 184],
    [763, 135],
    [1082, 173],
  ],
  [
    [760, 292],
    [964, 260],
    [1164, 341],
  ],
  [
    [166, 449],
    [432, 487],
    [781, 430],
    [1055, 487],
  ],
] as const

function paint(
  c: CanvasRenderingContext2D,
  model: ReturnType<typeof aircraft>,
  t: number,
) {
  c.clearRect(0, 0, 1280, 720)
  const enter = ease((t - 12) / 2.8),
    exit = ease((t - 15.65) / 1.75),
    ui = ease((t - 16.5) / 1.6)
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    r = 0,
  ) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  function label(
    text: string,
    x: number,
    y: number,
    size = 14,
    color = paper,
    weight = 400,
  ) {
    c.fillStyle = color
    c.font = `${weight} ${size}px "IBM Plex Mono", monospace`
    c.fillText(text, x, y)
  }
  const shade = c.createLinearGradient(0, 0, 0, 720)
  shade.addColorStop(0, '#020916aa')
  shade.addColorStop(0.45, '#08163133')
  shade.addColorStop(1, '#030918de')
  c.globalAlpha = ease(t - 12)
  c.fillStyle = shade
  c.fillRect(0, 0, 1280, 720)
  const x = -410 + enter * 825 + (t - 12) * 26 - exit * 281
  const y = 520 - 206 * enter - 62 * exit + 9 * Math.sin(t * 2)
  const w = (790 - 242 * enter) * (1 - exit)
  for (const [row, points] of bands.entries()) {
    if (exit === 1) break
    const sprite = model.draw(
      t + row * 0.19,
      0.52 + row * 0.29 + 0.14 * Math.sin(t),
    )
    for (const [i, [cx, cy]] of points.entries()) {
      const progress = ease((t - 12 - row * 0.31 - i * 0.16) / 1.55)
      const dx = (row === 1 ? 1 : -1) * (1 - progress) * 1420
      const sx = cx + dx + 9 * (t - 15) + exit * (cx * 0.53 + 157 - cx)
      const sy =
        cy + 75 * (1 - progress) + 8 * Math.sin(t * 2 + i + row) - exit * 14
      const size = (146 + row * 36 + i * 6) * (1 - exit)
      c.globalAlpha = ease(t - 12)
      if (size > 1)
        c.drawImage(
          sprite,
          sx - size / 2,
          sy - (size * 27) / 88,
          size,
          (size * 54) / 88,
        )
    }
  }
  c.globalAlpha = ease(t - 12)
  let frame: HTMLCanvasElement | undefined
  const droneFrame = () => (frame ??= model.draw(t, 0.11 + (t - 12) * 0.23))
  if (w > 1)
    c.drawImage(droneFrame(), x - w / 2, y - (w * 27) / 88, w, (w * 54) / 88)
  c.globalAlpha = ease(t - 12.7) * (1 - ease(t - 15.7))
  label('01    /    TAIPEI    +    NIGHT FLIGHT', 64, 82, 15, cyan)
  label('12 drones. One live view.', 64, 609, 38)
  c.globalAlpha = ui
  if (ui === 0) {
    c.globalAlpha = 1
    return
  }
  const count = radar(c, t)
  const scan = 1280 * ui
  rect(0, 0, scan, 720, '#03172f44')
  rect(scan, 0, 2, 720, '#7cddff99')
  rect(36, 32, 1208, 62, '#071322ec', 12)
  label('◈', 58, 73, 28, cyan)
  label('Drone Field Monitor', 100, 72, 24, paper, 600)
  label('TAIPEI    /    XINYI', 450, 69, 15, muted)
  label(
    'SIMULATION     •     ' +
      new Date((t - 6) * 1000).toISOString().slice(11, 19),
    966,
    69,
    15,
    cyan,
  )
  const slide = 290 * (1 - ui)
  c.save()
  c.translate(slide, 0)
  rect(910, 114, 334, 427, '#081525f5', 14)
  label(
    'RADAR 01   /   ' + String(count).padStart(2, '0') + ' DETECTED',
    935,
    153,
    15,
    cyan,
  )
  if (t >= 23) drawLinkStatus()
  else drawSensorStatus(count)
  c.restore()
  if (t >= 23.8) {
    label(
      t < 26.6
        ? 'Three aircraft selected.'
        : 'Three radio links drop. Radar still sees all 12.',
      58,
      600,
      30,
    )
  } else if (t < 21.3) {
    c.globalAlpha = ui * (1 - ease((t - 20.9) / 0.4))
    label('Radar reveals the drones as it scans.', 58, 596, 32)
  } else {
    c.globalAlpha = ease((t - 21.3) / 0.4)
    label('I built the interface that brought', 58, 573, 32)
    label('these feeds together at Tron Future.', 58, 614, 32)
  }
  c.globalAlpha = 1
  function drawLinkStatus() {
    const lost = t >= 26.6
    label('JAMMER 01', 935, 210, 22, '#ffbd65', 600)
    label(t >= 25.65 ? 'INTERFERENCE' : 'STANDBY', 935, 242, 16, '#ffbd65')
    label('AIRCRAFT       RADIO LINK', 935, 288, 15, muted)
    for (const [i, id] of demoLinks.entries()) {
      const y = 327 + i * 51
      const cue = linkCue(id, t)
      rect(934, y - 24, 284, 38, '#132538', 5)
      label('UAV 0' + id, 946, y, 17)
      label(cue.name, 1108, y, 17, cue.color, 600)
    }
    label(
      lost ? '09 LIVE    /    03 LOST' : '12 LIVE    /    00 LOST',
      935,
      500,
      17,
      cyan,
    )
  }
  function drawSensorStatus(count: number) {
    rect(932, 172, 290, 149, '#132538', 8)
    for (let i = 0; i < 10; i++) rect(945 + i * 29, 178, 1, 136, '#38506966')
    for (let i = 0; i < 5; i++) rect(939, 190 + i * 29, 276, 1, '#38506966')
    if (count > 0) c.drawImage(droneFrame(), 943, 166, 268, 164)
    label(count ? 'Quadcopter' : 'Scanning…', 935, 362, 26, paper, 600)
    label('SENSOR INPUTS', 935, 400, 13, muted)
    for (const [i, name] of ['Radar', 'Video', 'Telemetry'].entries()) {
      rect(935, 415 + i * 35, 282, 1, '#304056')
      label(name, 936, 439 + i * 35, 16)
      label(
        t > 17.8 + i * 0.55 ? '●  LIVE' : '○  SYNC',
        1140,
        439 + i * 35,
        14,
        t > 17.8 + i * 0.55 ? cyan : muted,
      )
    }
  }
}
export function Transition({ time }: { time: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drone = useRef<ReturnType<typeof aircraft> | null>(null)
  useLayoutEffect(
    () => () => {
      drone.current?.dispose()
      drone.current = null
    },
    [],
  )
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    if (time < 12) {
      ctx.clearRect(0, 0, 1280, 720)
      return
    }
    if (time < 31) {
      drone.current ??= aircraft()
      paint(ctx, drone.current, time)
    }
    if (time >= 30) engineering(ctx, time - 6)
  }, [time])
  return (
    <canvas
      ref={canvas}
      width={1280}
      height={720}
      className="pointer-events-none absolute inset-0 size-full object-contain"
    />
  )
}

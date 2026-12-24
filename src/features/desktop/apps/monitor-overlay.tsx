import type { MapRef } from '@notion-kit/map'
import { Car, Drone, Plane, RadioTower } from 'lucide-react'

import {
  type Contact,
  coordinates,
  jamRadius,
  sweepPeriod,
  trailPositions,
} from '@/features/desktop/apps/monitor-tracks'

export const icons = { drone: Drone, plane: Plane, vehicle: Car }
const tau = Math.PI * 2
const amber = '#ffbd65'
const green = '#66f1b8'

interface Props {
  map: MapRef
  targets: Contact[]
  active?: Contact
  radius: number
  seconds: number
  elapsed: number | null
  lost: boolean
  showCoverage: boolean
  pick: (id: string) => void
}
export function MonitorOverlay({
  map,
  targets,
  active,
  radius,
  seconds,
  elapsed,
  lost,
  showCoverage,
  pick,
}: Props) {
  // MapLibre mutates the same camera in place. Never cache screen coordinates by map identity.
  'use no memo'
  function point(x: number, y: number) {
    const { longitude, latitude } = coordinates(x, y)
    return map.project([longitude, latitude])
  }
  function project(x: number, y: number) {
    const p = point(x, y)
    return [p.x, p.y].join(',')
  }
  const origin = project(0, 0)
  function arc(r: number, start = 0, span = tau, steps = 96) {
    return Array.from({ length: steps + 1 }, (_, i) => {
      const a = start + (span * i) / steps
      return project(r * Math.sin(a), r * Math.cos(a))
    }).join(' ')
  }
  const sweep = (seconds * tau) / sweepPeriod
  const angle = active ? Math.atan2(active.x, active.y) : 0
  const fan = (r: number) => arc(r, angle - 0.62, 1.24, 36)
  const pitch = (map.getPitch() * Math.PI) / 180
  const heightScale = 0.38 * 2 ** (map.getZoom() - 13.6)
  const maxLiftPixels = 118
  const selectedColor = lost ? '#ff806f' : amber
  function marker(t: Contact) {
    const ground = map.project([t.longitude, t.latitude])
    const lift =
      Math.sin(pitch) * Math.min(maxLiftPixels, t.altitude * heightScale)
    const ahead = point(
      t.x + 10 * Math.sin((t.heading * Math.PI) / 180),
      t.y + 10 * Math.cos((t.heading * Math.PI) / 180),
    )
    const rotation =
      (Math.atan2(ahead.x - ground.x, ground.y - ahead.y) * 180) / Math.PI
    const selected = t === active
    return {
      target: t,
      selected,
      crossed: selected && lost,
      color: selected ? selectedColor : '#81e5ff',
      label: selected
        ? { x: 0, y: -28, textAnchor: 'middle' as const }
        : { x: 17, y: 4, textAnchor: 'start' as const },
      x: ground.x,
      y: ground.y - lift,
      lift,
      rotation,
    }
  }
  const markers = targets.map(marker)
  const focus = markers.find((m) => m.selected)
  function trail({ target, x, y, lift }: ReturnType<typeof marker>) {
    let start = { x, y }
    return trailPositions(target, seconds, radius).map((position, i) => {
      const p = point(position.x, position.y)
      const end = { x: p.x, y: p.y - lift }
      const segment = (
        <line
          key={i}
          x1={start.x}
          y1={start.y}
          x2={end.x}
          y2={end.y}
          opacity={1 - (i + 1) / 16}
        />
      )
      start = end
      return segment
    })
  }
  return (
    <svg
      className="pointer-events-none absolute inset-0 size-full text-cyan-200"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="wave">
          <stop offset="45%" stopColor={amber} stopOpacity="0" />
          <stop offset="100%" stopColor={amber} stopOpacity=".45" />
        </radialGradient>
      </defs>
      {[1, 0.66, 0.33].map((scale) => (
        <polygon
          key={scale}
          points={arc(radius * scale)}
          stroke={green}
          strokeOpacity={scale === 1 ? 1 : 0.45}
          fill={green}
          fillOpacity={scale === 1 ? 0.065 : 0}
        />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <polygon
          key={i}
          points={origin + ' ' + arc(radius, sweep - (i + 1) * 0.07, 0.071, 3)}
          fill={green}
          fillOpacity={(12 - i) * 0.024}
        />
      ))}
      <path
        d={`M${origin} L${project(radius * Math.sin(sweep), radius * Math.cos(sweep))}`}
        stroke={green}
        strokeWidth={2}
      />
      {showCoverage && (
        <polygon
          points={arc(jamRadius)}
          stroke={amber}
          strokeDasharray="5 5"
          fill={amber}
          fillOpacity=".035"
        />
      )}
      {focus && (
        <path
          d={`M${origin} L${focus.x},${focus.y}`}
          stroke={amber}
          strokeDasharray="4 4"
        />
      )}
      {elapsed !== null && (
        <g data-effect="jam">
          <polygon
            points={origin + ' ' + fan(jamRadius)}
            fill={amber}
            fillOpacity=".13"
            stroke={amber}
            strokeDasharray="8 5"
            strokeWidth="1.5"
          />
          {[0, 0.48, 0.96].map((delay) => {
            if (elapsed < delay) return null
            const phase = ((elapsed - delay) / 1.44) % 1
            const edge = fan(jamRadius * phase)
            return (
              <g key={delay} opacity={Math.min(1, phase * 8, (1 - phase) * 5)}>
                <polygon points={origin + ' ' + edge} fill="url(#wave)" />
                <polyline
                  points={edge}
                  stroke={amber}
                  strokeWidth="3"
                  fill="none"
                />
              </g>
            )
          })}
        </g>
      )}
      {markers.map((m) => (
        <g
          key={m.target.id}
          data-trail={m.target.id}
          stroke={m.color}
          strokeWidth={m.selected ? 3 : 2}
          strokeLinecap="round"
        >
          {trail(m)}
        </g>
      ))}
      <g transform={`translate(${origin})`} data-device="radar">
        <circle r={12} fill={elapsed !== null ? amber : green} />
        <RadioTower color="#061729" x={-8} y={-8} size={16} />
      </g>
      {markers
        .toSorted((a, b) => Number(a.selected) - Number(b.selected))
        .map(
          ({
            target: t,
            x,
            y,
            lift,
            rotation,
            selected,
            color,
            crossed,
            label,
          }) => {
            const Icon = icons[t.kind]
            return (
              <g key={t.id} transform={`translate(${x},${y})`} color={color}>
                {lift > 0 && (
                  <g stroke="currentColor" strokeWidth={1.5} fill="none">
                    <ellipse cy={lift} rx={6} ry={3} />
                    <line y2={lift} />
                  </g>
                )}
                {selected && (
                  <circle
                    r={21 + 2 * Math.sin(8 * seconds)}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  />
                )}
                <g
                  className="pointer-events-auto cursor-pointer hover:text-white"
                  onClick={() => pick(t.id)}
                >
                  <path
                    d="M-4 -15 L0 -22 L4 -15Z"
                    transform={`rotate(${rotation})`}
                    fill="currentColor"
                  />
                  <circle
                    r={13}
                    fill="#06182c"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  />
                  <Icon size={16} x={-8} y={-8} />
                  {crossed && (
                    <path
                      d="M-11 11L11 -11"
                      stroke="currentColor"
                      strokeWidth={3}
                    />
                  )}
                  <text
                    {...label}
                    stroke="#020617"
                    strokeWidth={3}
                    paintOrder="stroke"
                    fill="currentColor"
                  >
                    {t.id}
                  </text>
                  <circle r={15} fill="transparent" />
                </g>
              </g>
            )
          },
        )}
    </svg>
  )
}

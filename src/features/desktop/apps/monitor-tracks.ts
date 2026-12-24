import { taipei } from '@/features/map/night'

export const jamRadius = 600
export const sweepPeriod = 3.45

export function coordinates(eastMeters: number, northMeters: number) {
  return {
    latitude: taipei.center[1] + northMeters / 110800,
    longitude: taipei.center[0] + eastMeters / 100900,
  }
}

interface Motion {
  x: number
  y: number
  eastMps: number
  northMps: number
}

interface Track {
  id: string
  kind: 'vehicle' | 'drone' | 'plane'
  altitude: number
  at: (seconds: number) => Motion
}

function orbit(
  id: string,
  center: [number, number],
  options: {
    radius: number
    altitude: number
    speed: number
    phase?: number
  },
): Track {
  const { radius, altitude, speed, phase = 0 } = options
  return {
    id,
    kind: 'drone',
    altitude,
    at(seconds) {
      const angle = phase + (seconds * speed) / radius
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      return {
        x: center[0] + radius * cos,
        y: center[1] + radius * sin,
        eastMps: -speed * sin,
        northMps: speed * cos,
      }
    },
  }
}

function route(
  id: string,
  start: [number, number],
  {
    eastMps = 0,
    northMps = 0,
    altitude = 0,
  }: {
    eastMps?: number
    northMps?: number
    altitude?: number
  },
): Track {
  const wrap = (m: number) => ((((m + 1300) % 2600) + 2600) % 2600) - 1300
  return {
    id,
    kind: altitude ? 'plane' : 'vehicle',
    altitude,
    at(seconds) {
      return {
        x: wrap(start[0] + eastMps * seconds),
        y: wrap(start[1] + northMps * seconds),
        eastMps,
        northMps,
      }
    },
  }
}

const tracks = [
  orbit('D01', [0, 0], { radius: 320, altitude: 115, speed: 10 }),
  orbit('D02', [-680, 300], { radius: 200, altitude: 90, speed: 8 }),
  route('P03', [-60, 680], { eastMps: 82, altitude: 520 }),
  route('V04', [0, -420], { eastMps: 11 }),
  orbit('D05', [-265, -210], {
    radius: 115,
    altitude: 78,
    speed: -6,
    phase: Math.PI,
  }),
  orbit('D06', [340, 410], { radius: 180, altitude: 135, speed: -12 }),
  orbit('D07', [-110, 210], {
    radius: 135,
    altitude: 105,
    speed: 7,
    phase: Math.PI / 2,
  }),
  route('V08', [-690, -140], { northMps: 9 }),
  route('V09', [670, -315], { eastMps: -12 }),
  route('V10', [175, 720], { northMps: -8 }),
]

export function scan(seconds: number, radius: number) {
  return tracks
    .map(({ id, kind, altitude, at }) => {
      const { x, y, eastMps, northMps } = at(seconds)
      return {
        id,
        kind,
        altitude,
        at,
        x,
        y,
        ...coordinates(x, y),
        distance: Math.hypot(x, y),
        speed: Math.hypot(eastMps, northMps) * 3.6,
        heading: ((Math.atan2(eastMps, northMps) * 180) / Math.PI + 360) % 360,
      }
    })
    .filter((t) => t.distance <= radius)
}
export type Contact = ReturnType<typeof scan>[number]

export function trailPositions(
  target: Contact,
  seconds: number,
  radius: number,
) {
  const interval = target.kind === 'plane' ? 1 : 2
  const positions = []
  for (let age = 1; age <= 15 * interval; age++) {
    const { x, y } = target.at(seconds - age)
    if (Math.hypot(x, y) > radius) break
    if (age % interval === 0) positions.push({ x, y })
  }
  return positions
}

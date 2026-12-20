import {
  type Annex,
  type PlacedFurniture,
  annexEdge,
  buildCenter,
  canWalkAnnex,
  doorClips,
  emptyAnnex,
  furnitureAt,
  furnitureTurns,
} from '@/features/build/annex'
import { type Props, doorMessage, initialProps } from '@/features/cafe/props'
import {
  type Point,
  type Seat,
  type Visitor,
  position,
} from '@/features/cafe/visitor'
import { initialLeo } from '@/features/leo/leo'
import {
  type WorkshopMonitor,
  insideWorkshop,
  onStreet,
  streetFront,
  workshopBench,
  workshopBounds,
  workshopChairTravel,
  workshopChairs,
  workshopDesks,
  workshopDoor,
  workshopDoorDistance,
  workshopDoorWidth,
  workshopHinge,
} from '@/features/workshop/workshop-layout'

import layout from '@scene/layout.json' with { type: 'json' }

export { layout }

export type ScreenFocus =
  | { kind: 'laptop' | 'television' }
  | { kind: 'workshop'; monitor: WorkshopMonitor }

export interface Cafe {
  visitor: Visitor
  props: Props
  view: 'first-person' | 'pixel'
  orbit: number
  pixelZoom: boolean
  annex: Annex
  closedAnnexDoors: Set<number>
  litAnnexLamps: Set<number>
  leo: ReturnType<typeof initialLeo>
  crouched?: boolean
  running?: boolean
  jumpTime?: number
  screenFocus?: ScreenFocus & { returnView: Cafe['view'] }
  chairPositions?: Point[]
  workshopChairPositions: Point[]
  workshopDoorOpen: boolean
  workshopDoorAngle: number
  workshopSafeOpen: boolean
}

export const initialCafe: Cafe = {
  visitor: { kind: 'seated', yaw: layout.seat.yaw, pitch: layout.seat.pitch },
  props: initialProps(),
  view: 'first-person',
  orbit: -Math.PI / 4,
  pixelZoom: false,
  annex: emptyAnnex,
  closedAnnexDoors: new Set(),
  litAnnexLamps: new Set(),
  leo: initialLeo(),
  workshopChairPositions: workshopChairs.map(({ x, z }) => ({ x, z })),
  workshopDoorOpen: false,
  workshopDoorAngle: 0,
  workshopSafeOpen: false,
}

const bodyRadius = 0.18
const chairs = [...layout.windowChairs, ...layout.communalChairs]
const fixedFurniture = [
  layout.windowDesk,
  ...layout.benchSeats,
  ...layout.smallTables,
  layout.communal,
  layout.bar,
  layout.backBar,
  layout.shelf,
  layout.plant,
]
const catBed = { ...layout.props.cat, width: 0.68, depth: 0.55 }

type Footprint = Point & { width: number; depth: number }

function clears(point: Point, rect: Footprint, radius = bodyRadius) {
  const dx = Math.max(Math.abs(point.x - rect.x) - rect.width / 2, 0)
  const dz = Math.max(Math.abs(point.z - rect.z) - rect.depth / 2, 0)
  return Math.hypot(dx, dz) >= radius
}

function insideRoom({ x, z }: Point, radius = bodyRadius) {
  return (
    Math.abs(x) < layout.room.width / 2 - radius &&
    Math.abs(z) < layout.room.depth / 2 - radius
  )
}

function clearsFixed(point: Point, radius = bodyRadius) {
  return (
    insideRoom(point, radius) &&
    fixedFurniture.every((rect) => clears(point, rect, radius))
  )
}

function throughDoor(point: Point, { left, right }: typeof workshopDoor) {
  return (
    Math.abs(point.z - streetFront) <= bodyRadius &&
    point.x > left + bodyRadius &&
    point.x < right - bodyRadius
  )
}

function canWalkStreet(point: Point) {
  return (
    onStreet({ x: point.x - bodyRadius, z: point.z - bodyRadius }) &&
    onStreet({ x: point.x + bodyRadius, z: point.z - bodyRadius }) &&
    point.z < streetFront - bodyRadius
  )
}

function canWalkWorkshop(cafe: Cafe, point: Point) {
  const { left, right, front, back } = workshopBounds
  return (
    ((cafe.workshopDoorAngle < -1.12 && throughDoor(point, workshopDoor)) ||
      (point.x > left + bodyRadius &&
        point.x < right - bodyRadius &&
        point.z > front &&
        point.z < back - bodyRadius &&
        point.z - front > bodyRadius)) &&
    clears(point, workshopBench) &&
    workshopDesks.every((desk) => clears(point, desk)) &&
    workshopChairs.every((chair, index) =>
      clears(point, { ...chair, ...cafe.workshopChairPositions[index] }),
    )
  )
}

export function workshopDoorAction(cafe: Cafe) {
  const point = position(cafe.visitor)
  if (
    cafe.visitor.kind !== 'walking' ||
    cafe.workshopDoorOpen ||
    workshopDoorDistance(point) > 1.38
  )
    return
  return insideWorkshop(point) ? 'exit' : 'keypad'
}

export function advanceWorkshopDoor(cafe: Cafe, dt: number, reduce: boolean) {
  if (workshopDoorDistance(position(cafe.visitor)) > 1.8)
    cafe.workshopDoorOpen = false
  const target = cafe.workshopDoorOpen ? -Math.PI / 2 : 0
  const current = cafe.workshopDoorAngle
  cafe.workshopDoorAngle =
    reduce || Math.abs(target - current) < 0.006
      ? target
      : target + (current - target) * Math.exp(-14 * (dt || 1 / 60))
  return cafe.workshopDoorAngle !== target
}

function clearsWorkshopDoor(cafe: Cafe, point: Point) {
  if (workshopDoorDistance(point) > 2) return true
  const x = point.x - workshopHinge.x
  const z = point.z - workshopHinge.z
  const dx = -Math.cos(cafe.workshopDoorAngle)
  const dz = Math.sin(cafe.workshopDoorAngle)
  const along = Math.max(0, Math.min(workshopDoorWidth, x * dx + z * dz))
  return Math.hypot(x - along * dx, z - along * dz) >= bodyRadius + 0.033
}

export function canKeepVisitor(cafe: Cafe, annex: Annex) {
  const seat = cafe.visitor.kind === 'seated' ? cafe.visitor.seat : undefined
  if (seat?.kind === 'annex')
    return (
      furnitureAt(annex, seat.cell) === furnitureAt(cafe.annex, seat.cell) &&
      annexExit(annex, seat, cafe.closedAnnexDoors) !== undefined
    )
  const point = position(cafe.visitor)
  return (
    insideRoom(point) ||
    onStreet(point) ||
    insideWorkshop(point) ||
    throughDoor(point, layout.entry) ||
    canWalkAnnex(annex, point, bodyRadius, cafe.closedAnnexDoors)
  )
}

export function toggleAnnexDoor(cafe: Cafe, edge: number) {
  const opening = cafe.closedAnnexDoors.has(edge)
  if (doorClips(edge, opening, position(cafe.visitor), bodyRadius))
    return 'Step clear of the doorway first.'
  if (opening) cafe.closedAnnexDoors.delete(edge)
  else cafe.closedAnnexDoors.add(edge)
  return doorMessage(opening)
}

function chairLayout(cafe: Cafe) {
  if (!cafe.chairPositions) return chairs
  return chairs.map((chair, index) => ({
    ...chair,
    ...cafe.chairPositions?.[index],
  }))
}

export function canLeoWalk(cafe: Cafe, point: Point) {
  const visitor = position(cafe.visitor)
  return (
    Math.hypot(point.x - visitor.x, point.z - visitor.z) > 0.55 &&
    clearsFixed(point, 0.25) &&
    (Math.abs(point.z - catBed.z) < 0.06 || clears(point, catBed, 0.18)) &&
    chairLayout(cafe).every((chair) => clears(point, chair, 0.24))
  )
}

function tryStep(cafe: Cafe, target: Point, offset: Point) {
  if (
    (!insideRoom(target) &&
      !canWalkAnnex(cafe.annex, target, bodyRadius, cafe.closedAnnexDoors) &&
      !canWalkStreet(target) &&
      !canWalkWorkshop(cafe, target) &&
      !(cafe.props.doorOpen && throughDoor(target, layout.entry))) ||
    !clearsWorkshopDoor(cafe, target) ||
    fixedFurniture.some((rect) => !clears(target, rect)) ||
    !clears(target, catBed) ||
    Math.hypot(target.x - cafe.leo.x, target.z - cafe.leo.z) < 0.39
  )
    return false
  const positions = chairLayout(cafe)
  const blocked = positions.findIndex((chair) => !clears(target, chair))
  if (blocked < 0) return true
  const chair = positions[blocked]
  if (!chair || (!offset.x && !offset.z)) return false
  const moved = { x: chair.x + offset.x * 1.02, z: chair.z + offset.z * 1.02 }
  const start = chairs[blocked]
  if (
    !start ||
    Math.hypot(start.x - moved.x, start.z - moved.z) > 0.32 ||
    !clearsFixed(moved, 0.18) ||
    !clears(moved, catBed) ||
    !clears(cafe.leo, { ...chair, ...moved }, 0.27) ||
    !clears(target, { ...chair, ...moved }) ||
    !positions.every(
      (other, index) => index === blocked || clears(moved, other, 0.25),
    )
  )
    return false
  cafe.chairPositions = positions.map(({ x, z }, index) =>
    index === blocked ? moved : { x, z },
  )
  return true
}

export function walk(cafe: Cafe, side: number, forward: number, dt: number) {
  const visitor = cafe.visitor
  if (visitor.kind === 'seated' && visitor.seat?.kind === 'workshop') {
    const seat = visitor.seat
    const home = workshopChairs[seat.station]
    if (!home) return 0
    const basis = cafe.view === 'pixel' ? Math.PI - cafe.orbit : visitor.yaw
    const stride = (0.92 * dt) / Math.max(1, Math.hypot(side, forward))
    const dx = (Math.cos(basis) * side - Math.sin(basis) * forward) * stride
    const dz = (-Math.sin(basis) * side - Math.cos(basis) * forward) * stride
    const { side: lateral, back, forward: reach } = workshopChairTravel
    const x = Math.max(
      home.x - lateral,
      Math.min(home.x + lateral, seat.x + dx),
    )
    const z = Math.max(home.z - back, Math.min(home.z + reach, seat.z + dz))
    if (x !== seat.x || z !== seat.z) {
      cafe.workshopChairPositions[seat.station] = { x, z }
      visitor.seat = { ...seat, x, z }
    }
    return 0
  }
  if (visitor.kind !== 'walking') return 0
  const basis = cafe.view === 'pixel' ? Math.PI - cafe.orbit : visitor.yaw
  const speed = cafe.crouched ? 1.35 : cafe.running ? 3.7 : 2.18
  const stride = (speed * dt) / Math.max(1, Math.hypot(side, forward))
  const dx = (Math.cos(basis) * side - Math.sin(basis) * forward) * stride
  const dz = (-Math.sin(basis) * side - Math.cos(basis) * forward) * stride
  const oldX = visitor.x
  const oldZ = visitor.z

  if (tryStep(cafe, { x: visitor.x + dx, z: visitor.z }, { x: dx, z: 0 }))
    visitor.x += dx
  if (tryStep(cafe, { x: visitor.x, z: visitor.z + dz }, { x: 0, z: dz }))
    visitor.z += dz
  if (cafe.view === 'pixel' && (oldX !== visitor.x || oldZ !== visitor.z)) {
    visitor.yaw = Math.atan2(oldX - visitor.x, oldZ - visitor.z)
  }
  return Math.hypot(visitor.x - oldX, visitor.z - oldZ)
}

const jumpDuration = 0.54

export function advanceJump(cafe: Cafe, dt: number) {
  if (cafe.jumpTime === undefined) return
  const time = cafe.jumpTime + dt
  cafe.jumpTime = time < jumpDuration ? time : undefined
}

export function jumpHeight(cafe: Cafe) {
  if (cafe.jumpTime === undefined) return 0
  const progress = cafe.jumpTime / jumpDuration
  return 4 * 0.42 * progress * (1 - progress)
}

function seatOptions(cafe: Cafe): Seat[] {
  return [
    ...chairLayout(cafe).map(({ x, z, yaw }, index): Seat => ({
      x,
      z: index === 1 ? z - 0.04 : z,
      yaw: (yaw * Math.PI) / 180,
      kind: index < layout.windowChairs.length ? 'window' : 'communal',
    })),
    ...cafe.workshopChairPositions.map(({ x, z }, station): Seat => ({
      x,
      z,
      yaw: Math.PI,
      kind: 'workshop',
      station,
    })),
    ...layout.benchSeats.map(({ x, z }): Seat => ({
      x,
      z,
      yaw: -Math.PI / 2,
      kind: 'bench',
    })),
  ]
}

function reachableSeat(cafe: Cafe, chairIndex?: number) {
  const { x, z } = position(cafe.visitor)
  const options = seatOptions(cafe)
  const distance = (seat: Seat) => Math.hypot(x - seat.x, z - seat.z)
  const seat =
    chairIndex === undefined
      ? options.sort((a, b) => distance(a) - distance(b))[0]
      : options[chairIndex]
  return seat && distance(seat) < 0.88 ? seat : undefined
}

export function atSeat(cafe: Cafe) {
  return cafe.visitor.kind === 'seated' || reachableSeat(cafe) !== undefined
}

export function annexSeat(
  annex: Annex,
  item: PlacedFurniture,
): Seat | undefined {
  if (item.kind !== 'chair' && item.kind !== 'sofa') return
  const yaw = (furnitureTurns(annex, item) * Math.PI) / 2
  return {
    ...buildCenter(item.kind, item.cell, item.turns),
    kind: 'annex',
    cell: item.cell,
    yaw: yaw + (item.kind === 'sofa' ? -Math.PI / 2 : 0),
  }
}

function annexExit(annex: Annex, seat: Seat, closedDoors: ReadonlySet<number>) {
  for (const angle of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
    const yaw = seat.yaw + angle
    for (const distance of [0.52, 0.66]) {
      const point = {
        x: seat.x - Math.sin(yaw) * distance,
        z: seat.z - Math.cos(yaw) * distance,
      }
      if (canWalkAnnex(annex, point, bodyRadius, closedDoors)) return point
    }
  }
}

export function changePosture(cafe: Cafe, target?: number | Seat) {
  const visitor = cafe.visitor
  if (visitor.kind === 'seated') {
    const seat = visitor.seat ?? { ...layout.seat, kind: 'window' }
    if (seat.kind === 'workshop') {
      const clear = [
        { x: seat.x, z: seat.z - 0.59 },
        { x: seat.x + 0.63, z: seat.z },
        { x: seat.x - 0.63, z: seat.z },
      ].find((point) => canWalkWorkshop(cafe, point))
      if (clear)
        cafe.visitor = { kind: 'walking', ...clear, yaw: visitor.yaw, pitch: 0 }
      return
    }
    if (seat.kind === 'annex') {
      const clear = annexExit(cafe.annex, seat, cafe.closedAnnexDoors)
      if (clear)
        cafe.visitor = { kind: 'walking', ...clear, yaw: visitor.yaw, pitch: 0 }
      return
    }
    const standing =
      seat.kind === 'bench'
        ? { x: seat.x + 0.49, z: seat.z }
        : {
            x: seat.x + Math.sin(seat.yaw) * 0.5,
            z: seat.z + Math.cos(seat.yaw) * 0.5,
          }
    const positions = chairLayout(cafe)
    const candidates = [
      standing,
      ...(seat.kind === 'bench'
        ? [
            { x: seat.x + 0.54, z: seat.z - 0.61 },
            { x: seat.x + 0.54, z: seat.z + 0.61 },
          ]
        : []),
      {
        x: seat.x + Math.cos(seat.yaw) * 0.57,
        z: seat.z - Math.sin(seat.yaw) * 0.57,
      },
      {
        x: seat.x - Math.cos(seat.yaw) * 0.57,
        z: seat.z + Math.sin(seat.yaw) * 0.57,
      },
    ]
    const clear = candidates.find(
      (point) =>
        clearsFixed(point) &&
        clears(point, catBed) &&
        Math.hypot(point.x - cafe.leo.x, point.z - cafe.leo.z) >= 0.39 &&
        positions.every((chair) => clears(point, chair)),
    )
    if (!clear) return
    cafe.visitor = { kind: 'walking', ...clear, yaw: visitor.yaw, pitch: 0 }
  } else {
    const seat =
      typeof target === 'object'
        ? annexExit(cafe.annex, target, cafe.closedAnnexDoors)
          ? target
          : undefined
        : reachableSeat(cafe, target)
    if (seat)
      cafe.visitor = {
        kind: 'seated',
        seat,
        yaw: seat.yaw,
        pitch: layout.seat.pitch,
      }
  }
}

export function location(visitor: Visitor) {
  const { x, z } = position(visitor)
  if (insideWorkshop({ x, z })) return 'Hacker studio'
  if (onStreet({ x, z })) return 'Street'
  if (visitor.kind === 'seated') {
    if (visitor.seat?.kind === 'annex') return 'Reading room'
    if (visitor.seat?.kind === 'communal') return 'Communal table'
    if (visitor.seat?.kind === 'bench') return 'Wall seat'
    return 'Window seat'
  }
  if (x >= annexEdge) return 'Reading room'
  if (z < -2.55 && x > layout.entry.left - 0.22) return 'By the entrance'
  if (z < -1.82 && x < 2.2) return 'By the window'
  if (x < -1.1 && z > 2.02) return 'By the bookshelf'
  if (z > 2.18) return 'Rear aisle'
  if (x > 1.4 && z > -2.35) return 'At the bar'
  if (x < -2.1 && z < 2.05) return 'Wall tables'
  return 'Communal table'
}

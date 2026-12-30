import {
  CanvasTexture,
  MathUtils,
  Object3D,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three'

import type { Props } from '@/features/cafe/props'

const maxLiquidTilt = 0.36
const fillLevels = { full: 2, half: 1, empty: 0 }

export function positionHeldMug(position: Vector3, pitch: number, eye: number) {
  const down = MathUtils.smoothstep(-pitch, 0.24, 1.23)
  position.set(
    0.16 - 0.055 * down,
    eye - 0.24 + Math.max(-0.06, Math.sin(pitch) * 0.35),
    0.32 * down,
  )
}

function steamSprites(mug: Object3D) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, '#fff9eb')
  gradient.addColorStop(1, '#fff9eb00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  const map = new CanvasTexture(canvas)
  return Array.from({ length: 6 }, () => {
    const sprite = new Sprite(
      new SpriteMaterial({ map, transparent: true, depthWrite: false }),
    )
    mug.add(sprite)
    return sprite
  })
}

export function coffeeVisuals(
  mug: Object3D,
  surface: Object3D,
  carried: Object3D,
  placed: Object3D,
) {
  const steam = steamSprites(mug)
  const from = new Vector3()
  const target = new Vector3()
  let pickup = -Infinity
  let sipStart = -Infinity
  let tilt = 0

  let sipSound: HTMLAudioElement | undefined

  function sip(now: number) {
    sipStart = now
    sipSound ??= new Audio(import.meta.env.BASE_URL + 'coffee-sip.wav')
    sipSound.volume = 0.42
    sipSound.currentTime = 0
    void sipSound.play().catch(() => undefined)
  }

  function updateLiquid(level: Props['coffee']['level'], elapsed: number) {
    const draining = 1 - MathUtils.smoothstep(elapsed, 380, 660)
    const fill = fillLevels[level] + draining
    surface.visible = fill > 0
    surface.position.y = 0.018 + 0.039 * fill
    surface.rotation.x = -Math.min(maxLiquidTilt, mug.rotation.x)
    surface.scale.z = 1 / Math.cos(surface.rotation.x)
  }

  function updateSteam(now: number, visible: boolean) {
    steam.forEach((sprite, i) => {
      sprite.visible = visible
      if (!sprite.visible) return
      const t = (now / 1650 + i / steam.length) % 1
      sprite.position.set(
        0.012 * Math.sin(5 * t + i * 4),
        0.105 + t * 0.125,
        0.009 * Math.cos(i),
      )
      sprite.scale.set(0.025 + t * 0.04, 0.055 + t * 0.045, 1)
      sprite.material.opacity = 0.13 * Math.sin(Math.PI * t)
    })
  }

  function pickupMug(
    now: number,
    reduce: boolean,
    mouth: number | undefined,
    eye: number,
    pitch: number,
  ) {
    const pixel = mouth !== undefined
    if (mug.parent !== carried) {
      mug.getWorldPosition(from)
      carried.add(mug)
      pickup = now
    }
    const progress = reduce ? 1 : MathUtils.smoothstep(now - pickup, 0, 340)
    if (pixel) mug.position.set(0.16, 0.01, 0)
    else positionHeldMug(mug.position, pitch, eye - carried.position.y)
    if (progress < 1) {
      mug.position.lerp(carried.worldToLocal(target.copy(from)), 1 - progress)
      mug.position.y += 0.22 * progress * (1 - progress)
    }
  }

  function liftMug(
    level: Props['coffee']['level'],
    lift: number,
    mouth: number | undefined,
    eye: number,
    pitch: number,
    grip: Vector3,
  ) {
    const height = (mouth ?? eye) - carried.position.y
    if (mouth !== undefined)
      target.set(0.022, height - 0.065, 0.06 - 0.072 * tilt)
    else
      target.set(
        0.025,
        height - 0.153 + Math.sin(pitch) * 0.14,
        0.45 - Math.cos(pitch) * 0.14 - 0.055 * tilt,
      )
    mug.position.lerp(target, lift)
    mug.rotation.x = tilt * (level === 'empty' ? 0.96 : 0.56)
    mug.localToWorld(grip.set(0.073, 0.054, 0))
  }

  function update(
    coffee: Props['coffee'],
    now: number,
    reduce: boolean,
    mouth: number | undefined,
    eye: number,
    pitch: number,
    grip: Vector3,
  ) {
    const held = coffee.kind === 'carried'
    if (!held) sipStart = -Infinity
    const elapsed = reduce ? Infinity : now - sipStart
    const lift =
      MathUtils.smoothstep(elapsed, 0, 300) *
      (1 - MathUtils.smoothstep(elapsed, 600, 940))
    tilt =
      MathUtils.smoothstep(elapsed, 230, 470) *
      (1 - MathUtils.smoothstep(elapsed, 560, 780))
    if (held) {
      pickupMug(now, reduce, mouth, eye, pitch)
      liftMug(coffee.level, lift, mouth, eye, pitch, grip)
    } else {
      if (mug.parent !== placed) placed.add(mug)
      mug.rotation.x = 0
      mug.position.copy(coffee.spot)
    }
    updateLiquid(coffee.level, elapsed)
    updateSteam(now, !reduce && surface.visible && lift === 0)
    return !reduce && (elapsed < 940 || (held && now - pickup < 340))
  }
  return { update, sip, tilt: () => tilt }
}

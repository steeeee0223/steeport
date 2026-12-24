// Repeatable lighting keeps the same windows lit across film frames.
function facade() {
  const ctx = surface(128)
  ctx.fillStyle = '#363747'
  ctx.fillRect(0, 0, 128, 128)
  let seed = 83
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 6) {
      seed = (seed * 16807) % 2147483647
      const value = seed / 2147483647
      ctx.fillStyle =
        value < 0.035
          ? '#ffda99'
          : value < 0.12
            ? '#9bb2d0'
            : value < 0.3
              ? '#5a6072'
              : '#222535'
      ctx.fillRect(x, y, 4, 5)
    }
  }
  return ctx.getImageData(0, 0, 128, 128)
}
function surface(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Map texture canvas unavailable')
  return ctx
}

function pin(color: string, path: string) {
  const ctx = surface(192)
  ctx.scale(3, 3)
  ctx.translate(20, 1)
  const halo = ctx.createRadialGradient(12, 59, 1, 12, 59, 17)
  halo.addColorStop(0, color + 'aa')
  halo.addColorStop(1, color + '00')
  ctx.save()
  ctx.translate(0, 44.25)
  ctx.scale(1, 0.25)
  ctx.fillStyle = halo
  ctx.fillRect(-5, 42, 34, 34)
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(12, 59, 9, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
  ctx.strokeStyle = color
  ctx.lineWidth = 0.8
  ctx.stroke(new Path2D('M12 28V59'))
  ctx.fillStyle = color
  ctx.strokeStyle = '#e6efff'
  ctx.lineWidth = 1.2
  const shape = new Path2D('M12 29 Q1 18 1 12 A11 11 0 1 1 23 12 Q23 18 12 29Z')
  ctx.fill(shape)
  ctx.stroke(shape)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 1.5
  ctx.stroke(new Path2D(path))
  return ctx.getImageData(0, 0, 192, 192)
}
export const textures = {
  facade,
  cafe: () =>
    pin(
      '#e78c35',
      'M5 10H16V13Q16 18 11 18H10Q5 18 5 13Z M16 10H18Q22 13 16 15 M9 6V7 M13 6V7',
    ),
  park: () => pin('#1e956e', 'M12 5L7 12H9L6 16H18L15 12H17Z M12 16V19'),
  mall: () => pin('#9659d2', 'M6 9H18L17 18H7Z M9 10V8A3 3 0 0 1 15 8V10'),
  station: () =>
    pin(
      '#347ae2',
      'M7 6H17V16H7Z M7 12H17 M10 16L7 19 M14 16L17 19 M10 14H10.2 M14 14H14.2',
    ),
  museum: () =>
    pin('#dd873f', 'M5 10L12 6L19 10Z M8 12V16 M12 12V16 M16 12V16 M5 18H19'),
}

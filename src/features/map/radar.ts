// Fictional screen-space cues for the film, independent of real-world geography.
const contacts = [
  [216, 272, 45],
  [305, 213, 59],
  [418, 164, 34],
  [531, 196, 43],
  [674, 217, 65],
  [760, 294, 44],
  [690, 363, 37],
  [603, 442, 68],
  [475, 403, 34],
  [370, 463, 49],
  [267, 397, 60],
  [153, 351, 39],
] as const
const green = '#66f1b8'
const cyan = '#81e5ff'
const tau = Math.PI * 2
const amber = '#ffbd65'
const coral = '#ff806f'
export const demoLinks = [5, 6, 7]
export function linkCue(id: number, t: number) {
  const index = demoLinks.indexOf(id)
  if (index < 0 || t < 24.3 + index * 0.55) return { name: 'LIVE', color: cyan }
  return t < 26.6
    ? { name: 'SELECTED', color: amber }
    : { name: 'LOST', color: coral }
}
function quad(c: CanvasRenderingContext2D, color: string) {
  c.fillStyle = '#06182c'
  c.strokeStyle = color
  c.lineWidth = 2
  c.beginPath()
  c.arc(0, 0, 17, 0, tau)
  c.fill()
  c.stroke()
  for (const x of [-8, 8])
    for (const y of [-7, 7]) {
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(x, y)
      c.stroke()
      c.beginPath()
      c.arc(x, y, 3.4, 0, tau)
      c.stroke()
    }
  c.fillStyle = color
  c.fillRect(-3, -5, 6, 10)
}
export function radar(c: CanvasRenderingContext2D, t: number) {
  const sweep = Math.max(0, (t - 17.8) / 3.45) * tau
  const rx = 396,
    ry = 202
  c.save()
  c.translate(463, 317)
  c.save()
  c.scale(1, ry / rx)
  for (const ratio of [1, 0.66, 0.33]) {
    c.beginPath()
    c.arc(0, 0, rx * ratio, 0, tau)
    c.strokeStyle = ratio === 1 ? green : '#66f1b872'
    c.lineWidth = ratio === 1 ? 3 : 1.5
    if (ratio === 1) {
      c.fillStyle = '#0b604c44'
      c.fill()
    }
    c.stroke()
  }
  c.rotate(sweep - Math.PI)
  const trail = Math.min(sweep, 0.84)
  const glow = c.createConicGradient(-trail, 0, 0)
  glow.addColorStop(0, '#55ffb800')
  glow.addColorStop(trail / tau, '#55ffb885')
  glow.addColorStop(1, '#55ffb800')
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, rx, -trail, 0)
  c.fillStyle = glow
  c.fill()
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(rx, 0)
  c.strokeStyle = green
  c.lineWidth = 3
  c.stroke()
  c.restore()
  function badge(x: number, y: number, label: string, color: string) {
    c.fillStyle = '#051829ed'
    c.beginPath()
    c.roundRect(x, y, label.length * 9 + 22, 30, 6)
    c.fill()
    c.font = '600 15px "IBM Plex Mono", monospace'
    c.fillStyle = color
    c.fillText(label, x + 11, y + 20)
  }
  c.fillStyle = green
  c.beginPath()
  c.arc(0, 0, 17, 0, tau)
  c.fill()
  c.strokeStyle = '#061729'
  c.lineWidth = 2.5
  c.beginPath()
  c.moveTo(-5, 8)
  c.lineTo(0, -4)
  c.lineTo(5, 8)
  c.moveTo(-9, -1)
  c.arc(0, -1, 9, Math.PI, tau)
  c.stroke()
  badge(-128, -15, 'RADAR 01', green)
  badge(-409, -201, 'SIMULATED COVERAGE', green)
  if (t >= 22.6) drawCoverageFan()
  function drawCoverageFan() {
    c.save()
    c.globalAlpha *= Math.min(1, (t - 22.6) * 2)
    c.translate(147, -17)
    c.save()
    c.scale(1, 0.7)
    const start = -1.28,
      end = 0.98
    const radius = 236
    const elapsed = Math.max(0, t - 25.65)
    c.strokeStyle = amber
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, radius, start, end)
    c.closePath()
    c.fillStyle = '#ffac3920'
    c.fill()
    c.setLineDash([8, 5])
    c.stroke()
    c.setLineDash([])
    for (let wave = 0; wave < 3; wave++) {
      const age = elapsed - wave * 0.48
      if (age <= 0) continue
      const phase = (age / 1.44) % 1
      const front = radius * phase
      c.save()
      c.globalAlpha *= Math.min(1, phase * 8, (1 - phase) * 5)
      const wash = c.createRadialGradient(0, 0, front * 0.45, 0, 0, front)
      wash.addColorStop(0, '#ffad3700')
      wash.addColorStop(1, '#ffad3766')
      c.fillStyle = wash
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, front, start, end)
      c.fill()
      c.beginPath()
      c.arc(0, 0, front, start, end)
      c.lineWidth = 4
      c.stroke()
      c.restore()
    }
    c.restore()
    c.fillStyle = amber
    c.beginPath()
    c.arc(0, 0, 17, 0, tau)
    c.fill()
    c.fillStyle = '#162335'
    c.fillRect(-10, -1, 20, 9)
    for (const x of [-7, 0, 7]) c.fillRect(x - 1, -10, 2, 11)
    badge(-102, -54, 'JAMMER 01', amber)
    c.restore()
  }
  let count = 0
  for (const [i, [px, py, height]] of contacts.entries()) {
    const x = px - 463,
      y = py - 317
    const hit = Math.atan2(y / ry, x / rx) + Math.PI
    if (sweep < hit) continue
    count++
    const { name, color } = linkCue(i + 1, t)
    c.save()
    c.translate(x, y)
    c.strokeStyle = color
    c.lineWidth = 1.5
    c.beginPath()
    c.ellipse(0, 0, 7, 3, 0, 0, tau)
    c.stroke()
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(0, -height)
    c.stroke()
    c.translate(0, -height)
    if (name !== 'LIVE') {
      c.beginPath()
      c.arc(0, 0, 23 + 2 * Math.sin(8 * t), 0, tau)
      c.stroke()
    }
    quad(c, color)
    if (demoLinks.includes(i + 1) && t >= 23) {
      badge(26, -15, '0' + (i + 1), color)
      if (name === 'LOST') {
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(-13, 13)
        c.lineTo(13, -13)
        c.stroke()
      }
    }
    c.restore()
  }
  c.restore()
  return count
}

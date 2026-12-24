import { ease } from '@/features/map/ease'

type Point = [number, number]
const ink = '#14283c',
  cream = '#f6efde',
  blue = '#3884ff',
  mint = '#78e0da',
  gold = '#ffb455',
  night = '#081424'
const { PI, sin, cos } = Math
export function engineering(c: CanvasRenderingContext2D, t: number) {
  const paper = t < 33 || (t >= 54 && t < 60)
  const pen = paper ? ink : cream
  const accent = paper ? blue : mint
  const tick = Math.floor(t * 8)
  let seed = tick
  function jitter() {
    seed = (seed * 16807 + 31) % 2147483647
    return (seed / 2147483647 - 0.5) * (paper ? 2.5 : 0.65)
  }
  function group(x: number, y: number, s: number, draw: () => void, angle = 0) {
    if (s <= 0) return
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(s, s)
    draw()
    c.restore()
  }
  function line(points: Point[], color = pen, width = 3, fill = '') {
    c.beginPath()
    points.forEach(([x, y], i) => {
      if (i === 0) c.moveTo(x + jitter(), y + jitter())
      else c.lineTo(x + jitter(), y + jitter())
    })
    if (fill) {
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    r = 0,
    stroke = '',
  ) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = fill
    c.fill()
    if (stroke) {
      c.lineWidth = 3
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function dot(x: number, y: number, r: number, fill: string, stroke = '') {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * PI)
    c.fillStyle = fill
    c.fill()
    if (stroke) {
      c.lineWidth = 3
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function text(
    str: string,
    x: number,
    y: number,
    size: number,
    color = pen,
    bold = false,
  ) {
    c.fillStyle = color
    c.font = (bold ? '600 ' : '400 ') + size + 'px "IBM Plex Mono",monospace'
    c.fillText(str, x, y)
  }
  function grid() {
    box(0, 0, 1280, 720, paper ? cream : night)
    const color = paper ? '#42699218' : '#7baee214'
    for (let i = 0; i < 1280; i += 32) box(i, 0, 1, 720, color)
    for (let i = 0; i < 720; i += 32) box(0, i, 1280, 1, color)
  }
  function caption(title: string, copy: string) {
    text(title, 66, 77, 18, accent, true)
    text(copy, 66, 623, 31, pen, true)
    line(
      [
        [66, 655],
        [1210, 655],
      ],
      pen,
      1,
    )
    box(66, 653, (1144 * (t - 24)) / 42, 5, accent)
  }
  function drone() {
    for (const side of [-1, 1]) {
      const x = side * 68
      line(
        [
          [0, 2],
          [x, -10],
          [x, -23],
        ],
        pen,
        10,
      )
      line(
        [
          [x - 34, -25],
          [x + 34, -25],
        ],
        pen,
        3,
      )
      line(
        [
          [x - 30 * cos(t * 37), -27],
          [x + 30 * cos(t * 37), -27],
        ],
        accent,
        6,
      )
      line(
        [
          [side * 17, 6],
          [side * 30, 28],
          [side * 44, 28],
        ],
        pen,
        4,
      )
    }
    box(-36, -16, 72, 32, cream, 13, ink)
    dot(0, 16, 13, ink, cream)
    dot(2, 13, 5, blue)
  }
  function camera() {
    box(-29, 29, 58, 58, cream, 8, ink)
    line(
      [
        [-58, 88],
        [54, 88],
      ],
      ink,
      8,
    )
    box(-88, -53, 162, 102, '#9cb9cf', 16, ink)
    box(-102, -64, 190, 30, cream, 8, ink)
    dot(37, 2, 50, cream, ink)
    dot(37, 2, 39, ink)
    dot(37, 2, 24, blue)
    dot(46, -9, 8, cream)
    for (let i = 0; i < 4; i++)
      line(
        [
          [-70 + i * 11, -10],
          [-70 + i * 11, 12],
        ],
        ink,
        4,
      )
  }
  function dish() {
    line(
      [
        [-60, 90],
        [0, 8],
        [60, 90],
      ],
      ink,
      5,
      cream,
    )
    line(
      [
        [-68, 91],
        [66, 91],
      ],
      ink,
      7,
    )
    group(
      0,
      0,
      1,
      () => {
        const rim: Point[] = []
        for (let j = 0; j <= 24; j++)
          rim.push([j * 8 - 96, 44 - (j - 12) ** 2 * 0.42])
        line(rim, ink, 4, '#accbdd')
        line(
          [
            [-94, -16],
            [93, -16],
          ],
          ink,
          4,
        )
        line(
          [
            [-64, -16],
            [0, -70],
            [64, -16],
          ],
          ink,
        )
        dot(0, -70, 10, blue, ink)
        for (let i = 0; i < 3; i++) {
          c.beginPath()
          c.arc(0, -67, 23 + 17 * i, PI * 1.23, PI * 1.77)
          c.strokeStyle = blue
          c.lineWidth = 4
          c.stroke()
        }
      },
      -0.38 + 0.13 * sin(t * 2),
    )
  }
  function skyline(u: number) {
    box(0, 0, 640, 300, '#162c49')
    dot(492, 70, 40, '#ffe1a5')
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 20; i++) {
        const x = ((i * 79 + row * 30 + 1580 - u * (16 + row * 22)) % 1580) - 85
        const h = 40 + 55 * (1 + sin(i * 43 + row * 3)) - row * 19
        box(x, 300 - h, 73, h, ['#284869', '#1a3652', night][row]!)
        for (let a = 0; a < 4; a++)
          for (let b = 0; b < 5; b++)
            if (sin(i * 21 + a * 5 + b) > 0 && b * 18 < h - 16)
              box(x + 10 + a * 15, 310 - h + b * 18, 7, 4, gold)
      }
    }
    group(138 + u * 31, 95 + sin(u * 2) * 16, 0.66, drone)
  }
  function feed(x: number, y: number, scale: number, u: number) {
    group(x, y, scale, () => {
      box(0, 0, 640, 300, night, 14, pen)
      c.clip()
      skyline(u)
      dot(30, 29, 6, mint)
      text('SIM  /  CAM 01', 46, 35, 17, cream)
    })
  }
  function map() {
    for (let i = -4; i <= 4; i++) {
      line(
        [
          [-255, i * 36],
          [255, i * 36],
        ],
        '#517394',
        1,
      )
      line(
        [
          [i * 60, -156],
          [i * 60, 156],
        ],
        '#517394',
        1,
      )
    }
    line(
      [
        [-260, 102],
        [-90, 102],
        [-90, -34],
        [150, -34],
        [150, -150],
      ],
      blue,
      9,
    )
    for (let i = 0; i < 13; i++) {
      const x = -232 + ((i * 137) % 456),
        y = -115 + ((i * 73) % 240)
      box(x, y, 28, 19, '#334d69', 2)
    }
  }
  function tracks(u: number, pulseTime = t) {
    for (let i = 0; i < 3; i++) {
      const x = -205 + u * 35 + i * 31,
        y = 70 * sin(i * 2 + u * 0.65)
      const color = [mint, gold, '#90a2ff'][i]!
      line(
        [
          [x - 65, y - 14],
          [x - 26, y - 14],
          [x, y],
        ],
        color,
        3,
      )
      dot(x, y, 8, color, night)
      dot(x, y, 14 + 5 * sin(pulseTime * 4), 'transparent', color)
    }
  }
  function laptop(u: number, videoTime = u - 0.6) {
    box(-470, -251, 940, 492, ink, 27, ink)
    box(-445, -220, 890, 430, night, 10)
    dot(0, -235, 4, mint)
    line(
      [
        [-470, 241],
        [-556, 277],
        [-510, 293],
        [510, 293],
        [556, 277],
        [470, 241],
      ],
      ink,
      4,
      '#abc5d4',
    )
    line(
      [
        [-104, 261],
        [100, 261],
      ],
      ink,
      5,
    )
    group(-167, 0, ease(u * 1.7), () => {
      map()
      tracks(u)
    })
    group(270, -103, ease(videoTime * 1.6), () => feed(-141, -66, 0.44, u))
    group(270, 85, ease((u - 1.1) * 1.6), () => {
      for (let i = 0; i < 3; i++) {
        text(['RADAR', 'VIDEO', 'TELEMETRY'][i]!, -130, i * 44 - 32, 21, cream)
        dot(119, i * 44 - 40, 7, mint)
      }
    })
  }
  function hardware(u: number) {
    caption(
      '02    /    HARDWARE INTEGRATION',
      u < 4.4
        ? 'Device data flows into a shared state.'
        : 'Camera video takes a separate streaming path.',
    )
    const interference = ease((u - 4.4) / 0.65)
    function jammer() {
      for (const x of [-56, 0, 56]) {
        line(
          [
            [x, -15],
            [x, -92],
          ],
          ink,
          7,
        )
        dot(x, -92, 6, ink)
      }
      box(-92, -28, 184, 96, cream, 12, ink)
      box(-76, -9, 152, 41, ink, 5)
      for (let j = 0; j < 6; j++) box(-62 + j * 15, 1, 7, 20, '#8aa9b9')
      dot(50, 11, 9, interference > 0 ? gold : mint)
      line(
        [
          [-68, 51],
          [65, 51],
        ],
        ink,
      )
    }
    const video = '#b55020'
    function flow(
      x: number,
      y: number,
      end: number,
      start: number,
      color: string,
    ) {
      if (u < start) return
      const progress = ease((u - start) * 2)
      const edge = x + (end - x) * progress
      line(
        [
          [x, y],
          [edge, y],
        ],
        color,
      )
      line(
        [
          [edge - 10, y - 6],
          [edge, y],
          [edge - 10, y + 6],
        ],
        color,
      )
      if (progress === 1)
        dot(x + (end - x) * ((u - start) % 1), y, 6, cream, color)
    }
    const devices = [dish, jammer, drone, camera]
    const rows = [157, 262, 367, 495]
    for (const [i, draw] of devices.entries()) {
      const y = rows[i]!
      const delay = i === 3 ? 3.9 : 0.56 + i * 0.24
      group(126, y, ease((u - delay) * 2.5), () => {
        group(0, 0, 0.38, draw)
        text(
          ['RADAR', 'JAMMER', 'TELEMETRY', 'CAMERA'][i]!,
          68,
          7,
          21,
          ink,
          true,
        )
      })
      if (i < 3 && u > 1.56) {
        line(
          [
            [335, y],
            [385, y],
            [385, 262],
          ],
          blue,
          2.5,
        )
        dot(335 + 50 * ((u + i * 0.31) % 1), y, 4, blue)
      }
    }
    flow(385, 262, 478, 1.7, blue)
    if (u > 1.56) dot(385, 262, 6, blue)
    flow(335, 495, 478, 4.3, video)
    group(580, 262, ease((u - 1.95) * 2), () => {
      box(-100, -32, 200, 64, ink, 10)
      text('DEVICE STATE', -79, 8, 22, cream, true)
    })
    group(580, 495, ease((u - 4.52) * 2), () => {
      box(-100, -32, 200, 64, video, 10)
      text('MEDIA SOURCE', -79, 8, 22, cream, true)
      text('RTSP VIDEO', -53, -49, 18, video, true)
    })
    function cable(y: number, port: number, start: number, color: string) {
      if (u < start) return
      const progress = ease((u - start) * 1.8)
      const route = new Path2D()
      route.moveTo(680, y)
      route.bezierCurveTo(765, y, 715, port, 804, port)
      c.save()
      c.lineWidth = 3
      c.strokeStyle = color
      c.setLineDash([230 * progress, 300])
      c.stroke(route)
      c.restore()
      if (progress === 1) {
        const f = (u - start) % 1,
          g = 1 - f
        dot(
          680 * g ** 3 +
            3 * 765 * g * g * f +
            3 * 715 * g * f * f +
            804 * f ** 3,
          y + (port - y) * ease(f),
          6,
          cream,
          color,
        )
        line(
          [
            [793, port - 6],
            [804, port],
            [793, port + 6],
          ],
          color,
        )
      }
    }
    cable(262, 316, 2.48, blue)
    cable(495, 404, 5.1, video)
    group(1008, 360, 0.415 * ease((u - 2.75) * 2), () =>
      laptop(u - 2.75, u - 5.62),
    )
  }
  function tracking(elapsed: number) {
    const spread = 2
    const updating = 4.5
    const resume = 6
    const steps = Math.floor(Math.max(0, elapsed - spread) * 3)
    const trackedPositionTime =
      elapsed < resume
        ? Math.min(steps * 0.5, 3.5)
        : 3.5 + (elapsed - resume) * 1.5
    caption(
      '03    /    REAL-TIME MAP',
      elapsed < resume
        ? 'The map had to keep up with every update.'
        : 'I reworked state updates for smoother tracking.',
    )
    seed = 33
    const gap = 107 * ease(elapsed / spread) * (1 - ease((elapsed - 7.6) / 1.9))
    for (let i = 0; i < 3; i++) {
      const y = 345 + (1 - i) * gap
      group(505, y, 0.74, () => {
        c.transform(1.12, 0.32, -0.87, 0.49, 0, 0)
        if (i === 0) {
          box(-273, -167, 546, 334, '#102338', 10, '#5385af')
          map()
        } else {
          box(-273, -167, 546, 334, '#3e78bb18', 10, i === 1 ? blue : mint)
          if (i === 1) tracks(trackedPositionTime, 33 + trackedPositionTime)
          else
            for (let k = 0; k < 3; k++)
              dot(
                -205 + trackedPositionTime * 35 + k * 31,
                70 * sin(k * 2 + trackedPositionTime * 0.65),
                22,
                '#73ffec18',
                mint,
              )
        }
      })
      if (gap > 3) {
        c.globalAlpha = gap / 107
        line(
          [
            [796, y + 46],
            [885, y],
            [950, y],
          ],
          accent,
          1.5,
        )
        text(
          ['BASE MAP', 'POSITIONS', 'VIEW STATE'][i]!,
          968,
          y + 6,
          22,
          cream,
          true,
        )
        c.globalAlpha = 1
      }
    }
    if (elapsed >= updating && elapsed < resume) {
      const phase = elapsed - updating
      c.save()
      c.globalAlpha = ease(phase / 0.15) * ease((resume - elapsed) / 0.15)
      box(0, 100, 1280, 480, '#08142499')
      box(400, 299, 480, 92, '#102338', 16, '#375670')
      dot(452, 345, 21, 'transparent', '#314a63')
      const angle = phase * PI * 2.6 - PI / 2
      c.beginPath()
      c.arc(452, 345, 21, angle, angle + PI * 1.35)
      c.strokeStyle = mint
      c.lineWidth = 4
      c.stroke()
      text('Reworking state updates…', 496, 353, 24, cream, true)
      c.restore()
    }
  }
  function streaming(elapsed: number) {
    caption(
      '04    /    LOW-LATENCY VIDEO',
      elapsed < 5.5
        ? 'I brought live camera feeds into the browser.'
        : 'The Media Source API helped reduce playback delay.',
    )
    feed(65, 155, 1.09, elapsed)
    for (let i = 0; i < 3; i++) {
      const y = 168 + i * 117
      const active = ease((elapsed - i * 0.9) * 2)
      c.globalAlpha = 0.24 + 0.76 * active
      box(827, y, 373, 77, '#112941', 10, active === 1 ? mint : '#547091')
      text(
        ['RTSP stream', 'Media Source API', 'Browser playback'][i]!,
        853,
        y + 47,
        24,
      )
      if (i < 2) {
        line(
          [
            [1010, y + 77],
            [1010, y + 117],
          ],
          mint,
          2,
        )
        dot(1010, y + 78 + 38 * ((elapsed * 1.6) % 1), 5, mint)
      }
      c.globalAlpha = 1
    }
    for (let i = 0; i < 28; i++)
      box(
        66 + i * 25,
        509,
        19,
        12,
        i < (elapsed * 9) % 28 ? mint : '#2a4058',
        2,
      )
  }
  function monitor(elapsed: number) {
    caption(
      '05    /    FRONTEND ENGINEERING',
      'One screen for the map, video and device status.',
    )
    group(640, 327, 0.88, () => laptop(elapsed))
  }
  function credits(elapsed: number) {
    const fade = ease(elapsed * 1.6) * (1 - ease((elapsed - 5) / 1))
    c.globalAlpha = fade
    group(640, 208, 1.05, () => {
      for (let i = 0; i < 3; i++)
        dot(0, 0, 65 + 33 * i, 'transparent', '#224260')
      group(0, 6 * sin(t * 2), 1, drone)
    })
    text('Working at Tron Future', 244, 455, 60, cream, true)
    text('FRONTEND ENGINEER    /    2024 – 2026', 338, 522, 27, mint)
    text('STEEPORT     •     EP. 02', 493, 634, 20, mutedBlue)
    c.globalAlpha = 1
    box(0, 0, 1280, 720, 'rgba(0,0,0,' + ease(elapsed - 5) + ')')
  }
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  if (t < 25) {
    c.beginPath()
    c.rect(0, 0, 1280 * ease(t - 24), 720)
    c.clip()
  }
  grid()
  const scenes = [
    { start: 24, draw: hardware },
    { start: 33, draw: tracking },
    { start: 43, draw: streaming },
    { start: 54, draw: monitor },
    { start: 60, draw: credits },
  ]
  const scene = scenes.findLast(({ start }) => t >= start) ?? scenes[0]!
  scene.draw(t - scene.start)
  const cut = scenes.find(
    ({ start }) => start > 24 && Math.abs(start - t) < 0.42,
  )?.start
  if (cut) {
    const x = 3200 * ease((t - cut + 0.42) / 0.84)
    line(
      [
        [x - 1600, 0],
        [x, 0],
        [x - 200, 720],
        [x - 1800, 720],
      ],
      blue,
      4,
      blue,
    )
  }
  c.restore()
}
const mutedBlue = '#96b1d2'

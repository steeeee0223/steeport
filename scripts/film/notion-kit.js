const c = document.querySelector('canvas').getContext('2d')
const ink = '#232522',
  paper = '#faf4e5',
  white = '#fffdf5',
  orange = '#f6a45d',
  red = '#d35436',
  blue = '#89bbee',
  mint = '#b9d5b7',
  gold = '#ffce59'
const { sin, cos, PI } = Math
const mix = (a, b, t) => a + (b - a) * t
let t, seed
function random() {
  seed = (1664525 * seed + 1013904223) >>> 0
  return seed / 4294967296
}
function ease(start, end) {
  const u = Math.min(1, Math.max(0, (t - start) / (end - start)))
  return u * u * (3 - 2 * u)
}
function pop(start) {
  const u = ease(start, start + 0.56)
  return u + sin(PI * u) * 0.18
}
function group(x, y, size, angle, paint) {
  if (size <= 0) return
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.rotate(angle)
  paint()
  c.restore()
}
function shape(path, fill, width = 4, color = ink) {
  if (fill) {
    c.fillStyle = fill
    c.fill(path)
  }
  if (width) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(path)
  }
}
function pen(path, fill, width, color) {
  shape(
    new Path2D(
      path.replace(/-?\d+(?:\.\d+)?/g, (n) => Number(n) + random() * 2.4 - 1.2),
    ),
    fill,
    width,
    color,
  )
}
function line(x, y, X, Y, width = 3, color = ink) {
  pen(
    `M ${x} ${y} Q ${(x + X) / 2} ${(y + Y) / 2 + random() * 4 - 2} ${X} ${Y}`,
    null,
    width,
    color,
  )
}
function dot(x, y, r, fill = ink, ry = r, width = 0) {
  const path = new Path2D()
  path.ellipse(x, y, r, ry, 0, 0, 2 * PI)
  shape(path, fill, width)
}
function box(x, y, w, h, fill, r = 12, width = 4) {
  const path = new Path2D()
  path.roundRect(x + random() - 0.5, y + random() - 0.5, w, h, r)
  shape(path, fill, width)
}
function type(
  value,
  x,
  y,
  size,
  style = 'bold',
  color = ink,
  align = 'center',
) {
  c.font =
    style === 'mono'
      ? `bold ${size}px "Courier New",monospace`
      : style === 'ui'
        ? `bold ${size}px Arial,sans-serif`
        : `${style} ${size}px Georgia,serif`
  c.fillStyle = color
  c.textAlign = align
  c.fillText(value, x, y)
}
function star(x, y, size, color = gold) {
  group(x, y, size * (1 + 0.1 * sin(t * 5 + x)), sin(t * 2 + y) * 0.16, () => {
    pen('M0 -36 Q4 -5 26 0 Q3 4 0 36 Q-4 5 -26 0 Q-4 -4 0 -36Z', color, 3)
  })
}
function spark(x, y, start) {
  const u = ease(start, start + 0.6)
  if (u === 0 || u === 1) return
  for (let i = 0; i < 8; i++)
    group(x, y, 1, (i * PI) / 4, () =>
      line(0, 18 + 65 * u, 0, 18 + 65 * u + sin(PI * u) * 24, 5, red),
    )
}
function cursor(x, y, size = 1) {
  group(x, y, size, -0.12, () => {
    pen('M0 0 L5 52 L18 39 L31 62 L43 56 L30 33 L50 30Z', ink, 6, white)
    pen('M0 0 L5 52 L18 39 L31 62 L43 56 L30 33 L50 30Z', ink, 1)
  })
}
function halftone(radius) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 10
  const dots = tile.getContext('2d')
  dots.fillStyle = '#fff'
  dots.fillRect(0, 0, 10, 10)
  dots.fillStyle = '#080808'
  for (const x of [2.5, 7.5]) {
    dots.beginPath()
    dots.arc(x, x, radius, 0, 2 * PI)
    dots.fill()
  }
  return c.createPattern(tile, 'repeat')
}
const shade = halftone(1.65)
const shadow = halftone(2.32)

function paw(x, y, size = 1, angle = 0) {
  group(x, y, size, angle, () => {
    pen(
      'M-30 -2 C-29 -44 25 -47 30 -6 Q38 28 15 27 Q7 32 -4 28 Q-17 31 -22 24 Q-33 20 -30 -2Z',
      '#fff',
      4,
      '#070707',
    )
    pen('M-28 -4 Q-26 -26 -8 -29 Q-25 -8 -20 22 Q-32 16 -28 -4Z', shade, 0)
    pen('M-10 27 Q-12 20 -9 12 M10 27 Q12 20 9 11', null, 3)
  })
}
function sunglasses() {
  const glint = 9 * sin(t * 3)
  pen('M-140 -51 Q-83 -57 0 -46 Q78 -60 139 -56', null, 9, '#fff')
  pen(
    'M-156 -47 Q-80 -53 0 -42 Q83 -56 154 -52 L151 -35 L136 -30 L112 17 Q74 32 35 18 L14 -20 Q0 -30 -14 -20 L-35 18 Q-75 31 -112 16 L-138 -31 L-155 -32 Z',
    '#050505',
    5,
    '#050505',
  )
  for (const side of [-1, 1]) {
    dot(128 * side, -38, 3, '#fff')
    group(side * 76 + glint, -10, 1, 0, () => {
      pen('M-28 20 L1 -27 L15 -27 L-19 20 Z', '#fff', 0)
      line(-8, 17, 23, -26, 3, '#fff')
    })
  }
  const flash = ease(1.8, 2.1) * (1 - ease(2.1, 2.45))
  if (flash) star(116, -43, flash, white)
}
function leo(x, y, size, look, peek = 0) {
  group(
    x,
    y + 3 * sin(t * 3),
    size,
    -0.06 + 0.04 * sin(t * 2) + peek * 0.15,
    () => {
      pen(
        'M-103 -49 Q-122 -115 -117 -169 Q-103 -167 -55 -107 Q-4 -121 57 -107 Q96 -159 115 -174 Q119 -106 101 -52 Q111 -20 106 3 L117 14 L100 16 L105 24 Q75 39 55 57 Q2 111 -59 55 L-108 23 L-99 16 L-116 10 Q-103 -7 -103 -49Z',
        '#fff',
        6,
        '#060606',
      )
      pen(
        'M-116 -168 Q-103 -167 -55 -106 Q-4 -121 57 -106 Q96 -159 114 -173 Q117 -106 100 -54 Q54 -60 27 -89 Q-14 -58 -103 -54Z',
        '#060606',
        4,
        '#060606',
      )
      pen(
        'M-104 -140 Q-101 -105 -94 -84 L-73 -101Z M103 -144 L76 -104 L92 -88Z',
        shade,
        0,
      )
      pen(
        'M-101 -53 Q-14 -58 27 -89 Q54 -60 99 -53 Q108 -22 103 4 L112 12 L94 14 L101 23 L66 45 Q53 23 17 16 L0 -5 L-17 18 Q-53 21 -71 44 L-103 23 L-91 15 L-111 9 Q-100 -10 -101 -53Z',
        shade,
        0,
      )
      pen('M-55 53 Q-2 83 54 54 Q0 106 -55 53Z', shadow, 0)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++)
          line(
            side * (49 + i * 4),
            27 + i * 6,
            side * (157 - 8 * i),
            10 + i * 25,
            4 - i * 0.7,
          )
        if (peek) {
          group(side * 55, -23, 0.86, side * -0.11, () => {
            pen('M-31 -5 L33 -5 Q5 29 -31 -5Z', '#fff', 4)
            dot(look * 12, 2, 6, ink, 9)
            line(-37, -6, 39, -6, 6)
          })
        }
      }
      group(0, -6 + 39 * peek, 0.79, -0.035, sunglasses)
      pen('M-11 24 L11 23 L0 33 Z', ink, 4)
      pen('M0 33 L-1 44 L-20 48 M-1 44 L16 46 L24 42', null, 4)
    },
  )
}
function browser(w, h) {
  box(9, 12, w, h, ink, 21)
  box(0, 0, w, h, white, 21, 5)
  line(1, 51, w, 51, 4)
  for (const [i, color] of [red, gold, mint].entries())
    dot(31 + 29 * i, 26, 8, color, 8, 3)
  line(w - 57, 26, w - 25, 26)
}
function pencil(x, y, s, angle) {
  group(x, y, s, angle, () => {
    pen('M-142 0 L-98 -17 H109 Q133 0 109 17 H-98Z', gold)
    pen('M-142 0 L-98 -17 L-93 -7 L-98 1 L-91 9 L-98 17Z', white, 3)
    pen('M-142 0 L-125 -6 L-125 6Z', ink, 2)
    line(-91, -5, 78, -5, 2)
    box(81, -17, 30, 34, '#f59e8c', 4, 3)
    box(69, -17, 15, 34, white, 2, 3)
  })
}
function cover() {
  const rise = pop(0.14)
  group(925, 367, 1 + 0.025 * sin(t * 1.7), -0.066, () => {
    dot(0, 212, 253, ink, 15)
    leo(6, -28 - 105 * rise, 1.03, sin(t * 2.5))
    group(-221, -68, 1, 0, () => {
      browser(442, 270)
      type('Aa', 40, 101, 24, 'ui', ink, 'left')
      type('Name', 92, 101, 24, 'ui', ink, 'left')
      line(0, 120, 442, 120)
      line(0, 192, 442, 192)
      line(240, 53, 240, 267)
      for (const [y, end, width, color] of [
        [155, 194, 123, blue],
        [227, 162, 94, mint],
      ]) {
        box(31, y - 14, 23, 28, null, 3, 3)
        line(68, y, end, y, 8)
        box(278, y - 18, width, 36, color, 18, 3)
      }
    })
    paw(-87, -67, pop(0.48))
    paw(92, -67, pop(0.64))
    cursor(133 + 29 * cos(1.4 * t), 104 + 19 * sin(2 * t), 1.2)
    spark(126, 90, 2.5)
  })
  group(78, 0, 1, 0, () => {
    type('STEVE TV  /  01', 4, 185, 24, 'mono', red, 'left')
    group(0, 322, pop(0.1), -0.045, () =>
      type('Making', 0, 0, 99, 'italic', ink, 'left'),
    )
    group(0, 448, pop(0.57), 0, () =>
      type('Notion Kit', 0, 0, 106, 'bold', ink, 'left'),
    )
    const u = ease(1.15, 1.85)
    if (u)
      group(4, 482, 1, 0, () => {
        c.scale(u, 1)
        pen('M0 9 Q171 -21 532 -5 Q215 -4 84 20', null, 6, red)
      })
  })
  group(621, 246, pop(1.25), -0.1, () => {
    pen('M18 -72 L-51 5 L-6 -3 L-40 65 L45 -25 L-1 -21Z', gold, 5)
  })
  group(1103, 141, pop(0.7), 0.2, () => {
    pen('M0 0 L22 -55 M16 14 L65 -27 M24 32 L73 23', null, 7, ink)
  })
  pencil(349, 592, 0.88, -0.14 + 0.05 * sin(t * 3))
}
const buttonDrafts = [
  { color: white, radius: 11, note: 'color?' },
  { color: blue, radius: 35, note: 'menu?' },
  { color: blue, radius: 11, split: true },
]
function button(x, y, s, draft = buttonDrafts.at(-1)) {
  group(x, y, s, 0, () => {
    box(-90, -35, 180, 70, draft.color, draft.radius)
    type('New', draft.split ? -24 : 0, 12, 36, 'ui')
    if (draft.split) {
      line(30, -35, 30, 35)
      pen('M46 -5 L59 7 L71 -5')
    }
  })
}
function menu() {
  box(-133, -80, 278, 175, ink)
  box(-141, -89, 278, 175, white)
  box(-128, -72, 252, 46, mint, 6, 0)
  for (const [i, name] of ['Table', 'List', 'Board'].entries()) {
    const y = -50 + i * 50
    type(name, -58, y + 10, 26, 'ui', ink, 'left')
    if (name === 'List') {
      line(-112, y - 9, -84, y - 9)
      line(-112, y, -84, y)
      line(-112, y + 9, -84, y + 9)
      continue
    }
    box(-111, y - 13, 28, 26, null, 3, 3)
    line(-98, y - 13, -98, y + 13)
    if (name === 'Table') line(-110, y, -84, y)
  }
}
function grid(progress = 1) {
  box(-300, -126, 600, 252, white, 6, 3)
  line(-6, -126, -6, 126)
  line(136, -126, 136, 126)
  type('Aa    Name', -278, -85, 22, 'mono', ink, 'left')
  type('Type', 64, -85, 23, 'ui')
  type('Status', 217, -85, 23, 'ui')
  for (let i = 0; i < 3; i++) {
    const y = -64 + i * 63
    line(-300, y, 300, y)
    const s = Math.min(1, Math.max(0, progress * 3 - i))
    group(0, y + 32, s, 0, () => {
      type(
        ['Notion Kit', 'Steeport', 'Parkour Videos'][i],
        -277,
        9,
        26,
        'ui',
        ink,
        'left',
      )
      line(20, 0, i === 2 ? 67 : 102, 0, 8)
      box(164, -17, 109, 34, i === 2 ? gold : mint, 16, 2)
    })
  }
}
function workbench({ start, heading }) {
  const apart = ease(12.25, 13.6) - ease(26, 29)
  const inspect = ease(6.7, 7.5) * (1 - ease(11.4, 12.4))
  group(640, 100, 1, -0.015, () => {
    type(
      heading.slice(0, Math.ceil(heading.length * ease(start, start + 1.2))),
      0,
      0,
      52,
      'italic',
    )
  })
  const zoom = 1 + 0.13 * ease(28, 31.8)
  group(640, 411, zoom, 0, () => {
    group(-382 * (1 - apart), -243 * (1 - apart), 1 - apart, 0, () =>
      browser(764, 480),
    )
    group(
      -226 - 112 * apart,
      -125 - 24 * apart,
      1 + apart * 0.23,
      -0.1 * apart,
      () => {
        if (apart > 0.4) box(-160, -47, 321, 90, white)
        type('Projects', -128, 15, 46, 'bold', ink, 'left')
        line(86, -29, 86, 23, 3, red)
      },
    )
    group(-171 * apart, 64 + 6 * apart, 1, 0.053 * apart, () =>
      grid(t < 20 ? 1 : ease(28.6, 30.6)),
    )
    const open = apart + (1 - apart) * ease(9, 9.4) * (1 - ease(11, 11.4))
    button(228 + 89 * apart, -125 - 33 * apart, 0.87 + 0.37 * apart)
    group(
      167 + 210 * apart,
      7 + 55 * apart,
      open * (1 - ease(27, 28.5)),
      0.11 * apart,
      menu,
    )
    if (apart > 0.5) {
      group(0, 0, apart, 0, () => {
        pen(
          'M-161 -179 Q-47 -236 133 -174 M108 -203 L133 -174 L92 -163',
          null,
          5,
          red,
        )
        star(-553, 32, 0.77)
        star(174, 136, 0.72, blue)
        star(528, -99, 0.62)
        pencil(-369, 254, 0.76, -0.09)
      })
    }
    const lensX = mix(-258, 258, ease(7.7, 8.94))
    const lensY = -120 + sin(t * 4) * 9
    group(lensX, lensY, inspect, 0, () => {
      pen('M59 72 L86 50 L185 174 Q185 197 155 200Z', orange, 5)
      dot(0, 0, 108, white, 108, 6)
      c.save()
      c.beginPath()
      c.arc(0, 0, 99, 0, PI * 2)
      c.clip()
      group(-lensX * 1.64, -lensY * 1.64, 1.64, 0, () => {
        type('Projects', -354, -110, 46, 'bold', ink, 'left')
        button(228, -125, 0.87)
        group(167, 7, open, 0, menu)
      })
      c.restore()
      pen('M-83 -19 Q-72 -66 -27 -82', null, 6, blue)
    })
    spark(lensX, lensY, 9)
    if (t > 13 && t < 18) {
      const u = ease(14.6, 16.75)
      cursor(mix(-145, 357, u), mix(114, -147, u) - 75 * sin(PI * u), 1.22)
      spark(357, -147, 16.75)
    }
  })
  if (t < 12.5) {
    group(121, 652, 0.96, -0.17, () => {
      leo(0, 0, 1, 1)
      paw(69, 74)
    })
    star(1130, 163, 0.81)
    star(1182, 212, 0.42, mint)
  }
  if (t > 28) {
    for (let i = 0; i < 3; i++) spark(889, 442 + i * 68, 28.95 + i * 0.62)
  }
}
function drafts() {
  type('Try it. Change it. Try it again.', 640, 122, 55, 'italic')
  for (const [i, draft] of buttonDrafts.entries()) {
    const at = 17.7 + i * 1.86
    const x = 235 + i * 405
    group(
      x,
      352 + sin(t * 2 + i) * 6,
      pop(at),
      [0.047, -0.05, 0.023][i],
      () => {
        box(-162, -139, 350, 305, ink)
        box(-171, -150, 350, 305, white)
        for (let y = -113; y < 155; y += 31) line(-169, y, 177, y, 1, '#cad4cc')
        group(0, -150, 1, -0.08, () => box(-62, -19, 124, 38, '#e9dcae', 1, 0))
        type('0' + (i + 1), -142, -82, 22, 'mono', red, 'left')
        button(0, -3, 1.4, draft)
        if (t <= at + 0.77) return
        if (draft.note) {
          pen(
            'M-125 87 Q-108 123 -38 108 M-62 91 L-38 108 L-56 127',
            null,
            4,
            red,
          )
          type(draft.note, 60, 118, 38, 'italic', red)
        } else {
          pen('M-35 99 L-10 120 L48 74', null, 8, '#38845b')
          star(143, -101, 0.78, gold)
        }
      },
    )
  }
  const x = 252 + 329 * (ease(19, 19.8) + ease(20.85, 21.65))
  pencil(x + 46, 584 + 16 * sin(t * 5), 1.18, -0.42)
  if (t > 21.9) {
    const reach = ease(22, 23.1)
    group(1146, 905 - 520 * reach, 1, -0.34, () => {
      pen('M-43 361 L-30 -8 Q11 -31 31 2 L60 361', shadow)
      pen('M-32 67 L18 84 L-33 99 M43 151 L-9 141 L41 122', '#070707', 0)
      paw(0, -17, 1.27)
    })
    spark(1133, 366, 23.02)
  }
}
const shots = [
  { at: 32.5, cursor: [850, 340], camera: [480, 213], zoom: 1.46 },
  { at: 33.7, cursor: [841, 307], camera: [480, 213], zoom: 1.46 },
  { at: 35, cursor: [667, 148], camera: [538, 232], zoom: 2.6 },
  { at: 36.25, cursor: [463, 192], camera: [526, 243], zoom: 2.6 },
  { at: 37.5, cursor: [463, 279], camera: [519, 258], zoom: 2.54 },
  { at: 39.375, cursor: [303, 153], camera: [368, 258], zoom: 2.1 },
  { at: 40.2, cursor: [232, 304], camera: [345, 263], zoom: 2.24 },
  { at: 41.25, cursor: [727, 148], camera: [561, 212], zoom: 2.12 },
  { at: 42.5, cursor: [761, 186], camera: [561, 212], zoom: 2.12 },
  { at: 43.8, cursor: [241, 302], camera: [358, 225], zoom: 2.23 },
  { at: 45, cursor: [726, 148], camera: [489, 208], zoom: 1.5 },
  { at: 47.5, cursor: [895, 421], camera: [480, 219], zoom: 1.38 },
]
const clicks = [35, 36.25, 37.5, 39.375, 41.25, 41.875, 42.1875, 42.5, 45]
function demo() {
  const next = shots.findIndex((shot) => shot.at > t)
  const from = shots[next - 1]
  const to = shots[next]
  const pointerMove = ease(from.at + 0.39, to.at)
  const cameraMove = ease(from.at + 0.1, to.at)
  const x = mix(from.cursor[0], to.cursor[0], pointerMove)
  const y = mix(from.cursor[1], to.cursor[1], pointerMove)
  const cx = mix(from.camera[0], to.camera[0], cameraMove)
  const cy = mix(from.camera[1], to.camera[1], cameraMove)
  const scale = mix(from.zoom, to.zoom, cameraMove)
  const index = clicks.filter((time) => time <= t).length
  c.fillStyle = 'white'
  c.fillRect(0, 0, 1280, 720)
  group(640, 360, scale, 0, () => {
    c.translate(-cx, -cy)
    c.drawImage(window.stills[index], 0, 0, 960, 550)
    cursor(x, y, 0.39)
  })
  for (const {
    at,
    cursor: [px, py],
  } of shots) {
    if (clicks.includes(at) && at !== 42.5)
      spark(640 + (px - cx) * scale, 360 + (py - cy) * scale, at)
  }
}
function ending() {
  group(640, 280, pop(47.42), 0, () => {
    type('Notion Kit', 0, 0, 117)
    pen('M-294 39 Q-112 13 278 30', null, 7, red)
    type('A table view for my own web apps.', 0, 117, 43, 'italic')
  })
  group(640, 627, pop(48.16), 0, () => {
    line(-410, 22, 410, 22, 5)
    leo(0, -29, 0.83, sin(t * 3), ease(49.2, 49.65) * (1 - ease(51.4, 51.86)))
    paw(-82, 21, 0.87)
    paw(82, 21, 0.87)
    if (t > 49.4) {
      group(135, -116, pop(49.4), 0.2, () => {
        pen('M0 -22 L18 -70 M24 -6 L63 -40 M35 13 L71 10', null, 7, red)
      })
    }
  })
}

// A fixed paper grain avoids noisy inter-frame compression.
seed = 22
const paperTexture = document.createElement('canvas')
paperTexture.width = 1280
paperTexture.height = 720
const texture = paperTexture.getContext('2d')
texture.fillStyle = paper
texture.fillRect(0, 0, 1280, 720)
for (let i = 0; i < 53000; i++) {
  texture.fillStyle = 'rgba(100,66,30,' + random() * 0.12 + ')'
  texture.fillRect(
    random() * 1280,
    random() * 720,
    random() * 2.8,
    random() * 1.6,
  )
}
const scenes = [
  { start: 0, draw: cover },
  { start: 5, draw: workbench, heading: 'What makes Notion feel so good?' },
  {
    start: 12.5,
    draw: workbench,
    heading: 'I took it apart.',
    continuous: true,
  },
  { start: 17.5, draw: drafts },
  { start: 25, draw: workbench, heading: 'Then I built my own table view.' },
  { start: 32.5, draw: demo },
  { start: 47.5, draw: ending },
]
const cuts = scenes.filter((scene) => scene.start && !scene.continuous)

window.draw = (absoluteSeconds) => {
  t = absoluteSeconds
  const jitterFrame = Math.floor(8 * t)
  seed = 37 + jitterFrame
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.drawImage(paperTexture, 0, 0)
  const scene = scenes.findLast((scene) => scene.start <= t)
  scene.draw(scene)
  for (const { start: cut, draw } of cuts) {
    if (Math.abs(t - cut) < 0.46) {
      const u = ease(cut - 0.46, cut + 0.46)
      group(640, 360, 1, -0.15, () => {
        const x = 3200 * u - 800
        box(x - 1600, -580, 1600, 1160, draw === demo ? white : gold, 20, 6)
        line(x - 39, -560, x - 39, 560, 9)
      })
    }
  }
}

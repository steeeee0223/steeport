import type { FeatureCollection, Polygon } from 'geojson'

// Stylized Taipei 101, in metres relative to the tower axis.
export const tower: FeatureCollection<Polygon> = {
  type: 'FeatureCollection',
  features: [],
}
function section(base: number, height: number, width: number, color: string) {
  const r = width / 2
  const ring = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ].map(([x = 0, y = 0]) => [
    121.56448 + (r * (x * 0.98 - y * 0.2)) / 100900,
    25.03396 + (r * (x * 0.2 + y * 0.98)) / 110800,
  ])
  tower.features.push({
    type: 'Feature',
    properties: { base, height, color },
    geometry: { type: 'Polygon', coordinates: [ring] },
  })
}
for (let i = 0; i < 12; i++) section(i * 10, i * 10 + 10, 80 - i * 2, '#336075')
for (let i = 0; i < 8; i++) {
  const base = 120 + i * 40
  for (let j = 0; j < 8; j++) {
    const z = base + j * 5
    section(z, z + 4, 51 + j * 1.6, '#26576a')
    section(z + 4, z + 5, 52 + j * 1.6, j === 7 ? '#80fff7' : '#52aabe')
  }
}
section(440, 453, 41, '#438399')
section(453, 470, 24, '#64c8ce')
section(470, 508, 5, '#c6ffff')
section(508, 511, 7, '#ff735c')

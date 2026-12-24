import type {
  FilterSpecification,
  LayerSpecification,
  StyleSpecification,
} from 'maplibre-gl'

import { tower } from '@/features/map/tower'

export const taipei = {
  center: [121.5645, 25.034] as [number, number],
  zoom: 15.46,
  pitch: 59,
  bearing: -32,
}
const layers: LayerSpecification[] = [
  { id: 'night', type: 'background', paint: { 'background-color': '#242533' } },
]
for (const [id, color] of Object.entries({
  landcover: '#192f2e',
  park: '#1d3937',
  water: '#0c1c32',
})) {
  layers.push({
    id,
    type: 'fill',
    source: 'world',
    'source-layer': id,
    paint: { 'fill-color': color },
  })
}
layers.push({
  id: 'blocks',
  type: 'fill',
  source: 'world',
  'source-layer': 'landuse',
  paint: {
    'fill-color': [
      'match',
      ['get', 'class'],
      'commercial',
      '#36303e',
      'residential',
      '#2c2c39',
      ['grass', 'cemetery', 'recreation_ground'],
      '#233e38',
      'transparent',
    ],
  },
})
layers.push({
  id: 'park-edge',
  type: 'line',
  source: 'world',
  'source-layer': 'park',
  minzoom: 13,
  paint: { 'line-color': '#4cae91', 'line-opacity': 0.38, 'line-width': 1.2 },
})
for (const [id, scale, color] of [
  ['edge', 1.22, '#191b27'],
  ['street', 1, '#494e62'],
  ['lane', 0.055, '#a0aac2'],
] as const) {
  layers.push({
    id,
    type: 'line',
    source: 'world',
    'source-layer': 'transportation',
    layout: { 'line-join': 'round' },
    paint: {
      'line-color': color,
      'line-width': [
        'interpolate',
        ['exponential', 2],
        ['zoom'],
        10,
        0.18 * scale,
        16,
        [
          '*',
          scale,
          [
            'match',
            ['get', 'class'],
            ['motorway', 'trunk', 'primary'],
            17,
            ['secondary', 'tertiary'],
            11,
            ['minor', 'service'],
            5,
            1.4,
          ],
        ],
        20,
        130 * scale,
      ],
      'line-opacity': id === 'lane' ? 0.55 : 1,
      ...(id === 'lane' ? { 'line-dasharray': [3, 4] } : {}),
    },
  })
}
for (const [id, width, color, blur] of [
  ['glow', 19, '#216aff', 10],
  ['main', 4, '#499cff', 0],
] as const) {
  layers.push({
    id,
    type: 'line',
    source: 'world',
    'source-layer': 'transportation',
    filter: ['in', 'class', 'motorway', 'primary', 'trunk'],
    paint: {
      'line-color': color,
      'line-blur': blur,
      'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.3, 16, width],
      'line-opacity': 0.7,
    },
  })
}
const city = {
  id: 'city',
  type: 'fill-extrusion',
  source: 'world',
  'source-layer': 'building',
  // Replace only the tower footprint, preserving the adjacent shopping centre.
  filter: [
    'any',
    ['<', ['coalesce', ['get', 'render_height'], 0], 100],
    [
      '>',
      ['distance', { type: 'Point', coordinates: [121.56448, 25.03396] }],
      36,
    ],
  ],
  minzoom: 13,
  paint: {
    'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
    'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
    'fill-extrusion-color': [
      'interpolate',
      ['linear'],
      ['coalesce', ['get', 'render_height'], 6],
      0,
      '#292b39',
      30,
      '#414353',
      90,
      '#363544',
      200,
      '#536585',
      500,
      '#46c7db',
    ],
  },
} satisfies LayerSpecification
// Each facade occupies the footprint once, avoiding coplanar flicker during pans.
layers.push(
  { ...city, maxzoom: 14 },
  {
    ...city,
    id: 'low-rise',
    minzoom: 14,
    filter: [
      'all',
      city.filter,
      ['<', city.paint['fill-extrusion-height'], 45],
    ],
  },
)
const highRise = [
  'all',
  city.filter,
  ['>=', city.paint['fill-extrusion-height'], 45],
] satisfies FilterSpecification
layers.push(
  {
    ...city,
    id: 'windows',
    filter: highRise,
    minzoom: 14,
    paint: {
      'fill-extrusion-pattern': 'facade',
      'fill-extrusion-height': city.paint['fill-extrusion-height'],
      'fill-extrusion-base': city.paint['fill-extrusion-base'],
    },
  },
  {
    ...city,
    id: 'roofs',
    filter: highRise,
    minzoom: 14,
    paint: {
      'fill-extrusion-base': ['get', 'render_height'],
      'fill-extrusion-height': ['+', ['get', 'render_height'], 1],
      'fill-extrusion-color': '#414355',
    },
  },
)
layers.push({
  id: 'tower',
  type: 'fill-extrusion',
  source: 'tower',
  minzoom: 13,
  paint: {
    'fill-extrusion-height': ['get', 'height'],
    'fill-extrusion-base': ['get', 'base'],
    'fill-extrusion-color': ['get', 'color'],
  },
})
layers.push({
  id: 'landmarks',
  type: 'symbol',
  source: 'world',
  'source-layer': 'poi',
  minzoom: 14,
  filter: [
    'all',
    ['in', 'class', 'railway', 'park', 'museum', 'shop', 'cafe'],
    ['any', ['!=', 'class', 'shop'], ['==', 'subclass', 'mall']],
    ['has', 'name'],
  ],
  layout: {
    'icon-image': [
      'match',
      ['get', 'class'],
      'cafe',
      'cafe',
      'shop',
      'mall',
      'railway',
      'station',
      'park',
      'park',
      'museum',
    ],
    'icon-anchor': 'bottom',
    'icon-offset': [0, 6],
    'icon-padding': 93,
    'icon-size': ['interpolate', ['linear'], ['zoom'], 14, 0.54, 17, 0.97],
    'symbol-sort-key': [
      'match',
      ['get', 'class'],
      'cafe',
      100,
      'railway',
      3,
      'park',
      2,
      1,
    ],
  },
})
export const nightStyle: StyleSpecification = {
  version: 8,
  light: {
    anchor: 'map',
    position: [1.5, 215, 48],
    intensity: 0.62,
    color: '#edefff',
  },
  sky: {
    'sky-color': '#11192e',
    'horizon-color': '#354360',
    'fog-color': '#1d2944',
    'fog-ground-blend': 0.65,
    'horizon-fog-blend': 0.1,
    'atmosphere-blend': 0,
  },
  sources: {
    tower: { type: 'geojson', data: tower, maxzoom: 19 },
    world: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
  },
  layers,
}

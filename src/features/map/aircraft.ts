import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export function aircraft() {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(880, 540, false)
  const scene = new Scene()
  const camera = new PerspectiveCamera(34, 880 / 540, 0.1, 50)
  camera.position.set(0, 2.9, 5.8)
  camera.lookAt(0, 0, 0)
  const body = new Group()
  scene.add(body, new HemisphereLight(0xc2d9ff, 0x516496, 1.65))
  const key = new DirectionalLight(0xfff2db, 3.3)
  key.position.set(-4, 6, 2)
  const rim = new DirectionalLight(0x49caff, 5)
  rim.position.set(1, 2, -4)
  scene.add(key, rim)
  const dark = 0x202737,
    white = 0xd9e3ed
  const rotors: Group[] = []
  const parts: Mesh<BufferGeometry, MeshStandardMaterial>[] = []
  function part(
    geometry: BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    parent = body,
    opacity = 1,
  ) {
    const material = new MeshStandardMaterial({
      color,
      roughness: 0.4,
      metalness: 0.32,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
    })
    const mesh = new Mesh(geometry, material)
    parts.push(mesh)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  function box(
    w: number,
    h: number,
    d: number,
    color: number,
    x: number,
    y: number,
    z: number,
    r = 0.03,
  ) {
    return part(new RoundedBoxGeometry(w, h, d, 2, r), color, x, y, z)
  }
  box(0.79, 0.4, 1.62, dark, 0, 0, 0, 0.17)
  box(0.85, 0.31, 1.7, white, 0, 0.17, 0, 0.14)
  box(0.5, 0.055, 0.8, 0x8897ac, 0, 0.317, -0.2)
  for (let i = 0; i < 5; i++)
    box(0.32, 0.013, 0.032, dark, 0, 0.348, -0.46 + i * 0.09)
  box(0.55, 0.36, 0.44, dark, 0, -0.19, 0.76, 0.09)
  for (const [r, z, c] of [
    [0.17, 0.99, 0x8795a6],
    [0.142, 1.02, 0x090e18],
    [0.09, 1.05, 0x225680],
  ] as const) {
    part(new CylinderGeometry(r, r, 0.06, 32), c, 0, -0.18, z).rotation.x =
      Math.PI / 2
  }
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const px = x * 1.48,
        pz = z * 1.08
      box(1.62, 0.155, 0.205, white, x * 0.87, 0.02, z * 0.73).rotation.y =
        -x * z * 0.52
      box(0.12, 0.44, 0.15, dark, px, -0.17, pz)
      part(new CylinderGeometry(0.19, 0.16, 0.24, 24), dark, px, 0.11, pz)
      const lamp = part(
        new CylinderGeometry(0.17, 0.17, 0.055, 24),
        white,
        px,
        -0.024,
        pz,
      )
      lamp.material.emissive.setHex(z > 0 ? 0x19ffff : 0xff492b)
      lamp.material.emissiveIntensity = 2
      part(new CylinderGeometry(0.09, 0.11, 0.14, 20), 0x8797b0, px, 0.28, pz)
      const rotor = new Group()
      rotor.position.set(px, 0.36, pz)
      body.add(rotor)
      rotors.push(rotor)
      part(
        new CylinderGeometry(0.94, 0.94, 0.009, 48),
        0x6d8399,
        0,
        0,
        0,
        rotor,
        0.2,
      )
      for (let j = 0; j < 6; j++) {
        part(
          new BoxGeometry(1.85, 0.015, 0.098),
          dark,
          0,
          0.01,
          0,
          rotor,
          0.5 - j * 0.082,
        ).rotation.y = j * 0.15
      }
    }
  return {
    draw(t: number, heading: number) {
      body.rotation.set(
        0.1 * Math.sin(t * 2),
        heading,
        0.15 * Math.sin(t * 1.7),
      )
      rotors.forEach((rotor, i) => {
        rotor.rotation.y = t * 19 * (i === 1 || i === 2 ? 1 : -1) + i
      })
      renderer.render(scene, camera)
      return renderer.domElement
    },
    dispose() {
      for (const { geometry, material } of parts) {
        geometry.dispose()
        material.dispose()
      }
      renderer.dispose()
    },
  }
}

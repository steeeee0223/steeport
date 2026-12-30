import {
  MathUtils,
  Mesh,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

import fragmentShader from '@/features/blog/globe.frag.glsl?raw'
import land from '@/features/blog/land.webp'

export function globe(host: HTMLElement) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true })
  const scene = new Scene()
  const camera = new PerspectiveCamera(40, 1, 0.01, 10)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.minDistance = 1.35
  controls.maxDistance = 4
  // Adapt Aceternity's PinPerspective to a city on the rotating sphere.
  // https://ui.aceternity.com/components/3d-pin
  const pin = document.querySelector<HTMLElement>('#pin')!
  const waves = document.querySelector<HTMLElement>('#waves')!
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const position = new Vector3()
  const projected = new Vector3()
  function ripple() {
    waves.replaceChildren()
    if (motion.matches) return
    for (const offset of [0, 2000, 4000]) {
      const wave = document.createElement('div')
      wave.className =
        'absolute inset-0 rounded-full border border-cyan-200/50 bg-sky-400/20 shadow-lg'
      waves.append(wave)
      wave.animate(
        { opacity: [0, 1, 0.5, 0], transform: ['scale(0)', 'scale(1)'] },
        { duration: 6000, delay: -offset, iterations: Infinity },
      )
    }
  }
  motion.addEventListener('change', ripple)
  ripple()
  let disposed = false
  const draw = () => {
    if (disposed) return
    renderer.render(scene, camera)
    projected.copy(position).project(camera)
    pin.hidden =
      position.dot(camera.position) <= 1 ||
      Math.hypot(projected.x, projected.y) > 1
    if (!pin.hidden) {
      const half = host.clientWidth / 2
      pin.style.transform = `translate3d(${(1 + projected.x) * half}px,${(1 - projected.y) * half}px,0)`
    }
  }
  const texture = new TextureLoader().load(land, draw)
  texture.wrapS = RepeatWrapping
  const sphere = new SphereGeometry(1, 192, 128)
  const earth = new Mesh(
    sphere,
    new ShaderMaterial({
      uniforms: { land: { value: texture } },
      vertexShader: `
      varying vec2 atlas;
      varying vec3 surface;
      varying vec3 eye;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        atlas = uv;
        surface = normalMatrix * normal;
        eye = -view.xyz;
        gl_Position = projectionMatrix * view;
      }`,
      fragmentShader,
    }),
  )
  scene.add(earth)
  host.append(renderer.domElement)
  const resize = new ResizeObserver(() => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(host.clientWidth, host.clientWidth)
    draw()
  })
  resize.observe(host)
  let frame = 0
  let active = ''
  function stop() {
    cancelAnimationFrame(frame)
    active = ''
  }
  controls.addEventListener('start', stop)
  controls.addEventListener('change', draw)
  function visit(link: HTMLElement, instant = false) {
    const { city, lng, lat } = link.dataset
    if (!instant && city === active) return
    stop()
    active = instant ? '' : city!
    const phi = MathUtils.degToRad(90 - Number(lat))
    const theta = MathUtils.degToRad(90 + Number(lng))
    position.setFromSphericalCoords(1, phi, theta)
    const from = controls.getAzimuthalAngle(),
      polar = controls.getPolarAngle(),
      radius = camera.position.length()
    const delta =
      MathUtils.euclideanModulo(theta - from + Math.PI, 2 * Math.PI) - Math.PI
    const start = performance.now()
    const reduced = motion.matches
    function move(now: number) {
      const t =
        instant || reduced ? 1 : Math.min(1, Math.max(0, (now - start) / 1250))
      const u = t * t * (3 - 2 * t)
      const distance =
        MathUtils.lerp(radius, instant ? 3.15 : 1.76, u) +
        Math.sin(Math.PI * u) * Math.min(1.3, Math.abs(delta))
      camera.position.setFromSphericalCoords(
        distance,
        MathUtils.lerp(polar, phi, u),
        from + delta * u,
      )
      controls.update()
      if (t < 1) frame = requestAnimationFrame(move)
      if (t === 1) draw()
    }
    move(start)
  }
  return {
    visit,
    dispose() {
      stop()
      disposed = true
      resize.disconnect()
      controls.dispose()
      sphere.dispose()
      earth.material.dispose()
      motion.removeEventListener('change', ripple)
      waves.replaceChildren()
      pin.hidden = true
      texture.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

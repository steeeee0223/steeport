import {
  ACESFilmicToneMapping,
  Box3,
  BufferGeometry,
  CircleGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  OrthographicCamera,
  PCFShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  Plane,
  Ray,
  Raycaster,
  SRGBColorSpace,
  Scene,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

import {
  type Annex,
  type BuildCamera,
  type BuildPreview,
  type BuildTool,
  annexEdge,
  annexFront,
  annexSize,
  cellPoint,
  edgeAt,
  isEdgeTool,
  partitionSize,
  pointCell,
  starterFront,
  starterSize,
} from '@/features/build/annex'
import { type AnnexFixture, annexVisuals } from '@/features/build/annex-visuals'
import { type Cafe, jumpHeight, layout } from '@/features/cafe/cafe'
import { floorLamps } from '@/features/cafe/floor-lamps'
import { propVisuals } from '@/features/cafe/prop-visuals'
import {
  type Placeable,
  type PropId,
  canReachSurface,
  inReach,
  isPlaceable,
  petHand,
  placed,
  propIds,
} from '@/features/cafe/props'
import { type Point, position } from '@/features/cafe/visitor'
import { visitorVisuals } from '@/features/cafe/visitor-visuals'
import { wallCutaways } from '@/features/cafe/wall-cutaways'
import { windowBreeze } from '@/features/cafe/window-breeze'
import { tabletMode } from '@/features/desktop/device'
import { laptopScreen } from '@/features/desktop/laptop-screen'
import { leoVisuals } from '@/features/leo/leo-visuals'
import { notebookCover } from '@/features/reader/notebook-cover'
import { televisionModel } from '@/features/television/television'
import { insideWorkshop, onStreet } from '@/features/workshop/workshop-layout'
import { workshopVisuals } from '@/features/workshop/workshop-visuals'
import { loadModel } from '@/shared/three/load-model'

export async function loadView(
  viewport: HTMLElement,
  onFailure: () => void,
  requestDraw: () => void,
) {
  const loader = new GLTFLoader()
  const immersive = document.body.classList.contains('immersive')
  const base = import.meta.env.BASE_URL
  const useDepthStreet =
    new URLSearchParams(location.search).get('street') === 'depth'
  const [
    gltf,
    exterior,
    irradiance,
    leoAsset,
    workshopAsset,
    workshopProps,
    ginkgos,
    palm,
    rhyzome,
    ipad,
    macbook,
    charger,
  ] = await Promise.all([
    loadModel(loader, base + 'cafe.glbz'),
    loadModel(
      loader,
      base + (useDepthStreet ? 'studies/street-depth.glbz' : 'street.glbz'),
    ).catch(() => null),
    new TextureLoader()
      .loadAsync(base + 'room-irradiance.png')
      .catch(() => null),
    loadModel(loader, base + 'models/leo.glbz'),
    loadModel(loader, base + 'models/workshop-setup.glbz').catch(() => null),
    loadModel(loader, base + 'models/workshop-props.glbz').catch(() => null),
    loadModel(loader, base + 'models/ginkgos.glbbr'),
    loadModel(loader, base + 'models/palm.glbbr'),
    loadModel(loader, base + 'models/rhyzome.glbbr'),
    loadModel(loader, base + 'models/ipad.glbbr'),
    loadModel(loader, base + 'models/macbook.glbbr'),
    loadModel(loader, base + 'models/charger.glbbr'),
  ])
  const room = gltf.scene
  const catRoot = new Group()
  catRoot.name = 'Leo'
  room.add(catRoot)
  const leo = leoVisuals(catRoot, leoAsset.scene)
  const lightMaps = [irradiance, irradiance?.clone()]
  for (const [index, map] of lightMaps.entries()) {
    if (!map) continue
    map.channel = index + 1
    map.colorSpace = SRGBColorSpace
    map.flipY = false
    map.needsUpdate = true
  }
  function node(name: string) {
    const object = room.getObjectByName(name)
    if (!object) throw new Error('Missing café model node ' + name)
    return object
  }

  const rightPanels = {
    plaster: node('Right_plaster'),
    baseboard: node('Baseboard001'),
  }
  const ceiling = node('Ceiling')
  const street = node('Street')
  if (useDepthStreet && exterior) {
    exterior.scene.traverse((object) => {
      if (
        object instanceof Mesh &&
        object.material instanceof MeshStandardMaterial
      ) {
        object.material = new MeshBasicMaterial({
          map: object.material.map,
          alphaTest: 0.42,
          toneMapped: false,
        })
      }
    })
  }
  if (exterior) street.add(exterior.scene)
  street.add(ginkgos.scene)
  const trees = ginkgos.scene.children.map((tree) => ({
    tree,
    bounds: new Box3().setFromObject(tree).expandByScalar(0.32),
  }))
  const toPixelCamera = new Ray()
  node('Rear_floor_plant').add(palm.scene)
  node('Table_plant').add(rhyzome.scene)

  const looseCable = charger.scene.getObjectByName('DeskCableLoose')
  const pluggedCable = charger.scene.getObjectByName('DeskCablePlugged')
  if (!looseCable || !pluggedCable)
    throw new Error('Missing charger cable poses')
  node('CableLoose').add(looseCable)
  node('CablePlugged').add(pluggedCable)
  node('Charger').add(charger.scene)

  const hinge = node('LaptopHinge')
  const baseMesh = macbook.scene.getObjectByName('MacBookBase')
  const lid = macbook.scene.getObjectByName('MacBookLid')
  if (!baseMesh || !lid) throw new Error('Missing MacBook base or lid')
  const laptop = node('Laptop')
  laptop.add(baseMesh, ipad.scene)
  const selectDevice = (tablet: boolean) => {
    ipad.scene.visible = tablet
    baseMesh.visible = hinge.visible = !tablet
    screen.setDevice(tablet, ipad.scene, hinge)
  }
  baseMesh.position.y = -0.021
  hinge.position.y = baseMesh.position.y + 0.012
  hinge.position.z += 0.00272
  hinge.add(lid)

  const avatar = visitorVisuals(node)
  const visitor = avatar.root
  const props = propVisuals(node)
  const television = televisionModel(node('Window_desk'), requestDraw)
  viewport.append(television.video)
  const tvSpot = layout.props.television
  television.root.position.set(tvSpot.x, tvSpot.y, tvSpot.z)
  television.root.rotation.y = MathUtils.degToRad(20)
  room.add(television.root)
  const targets = { ...props.targets, television: television.root }
  const screen = laptopScreen(viewport)
  hinge.add(screen.mesh)
  const animated = new Set(props.dynamic)
  const ring = new Mesh(
    new CircleGeometry(0.32, 16),
    new MeshBasicMaterial({
      color: '#e5b56d',
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  )
  ring.rotation.x = -Math.PI / 2

  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const canvas = renderer.domElement
  canvas.setAttribute('aria-label', 'Café view. Drag to turn the camera.')
  canvas.setAttribute('role', 'img')
  canvas.tabIndex = -1
  canvas.addEventListener('webglcontextlost', onFailure)
  viewport.prepend(canvas)

  const scene = new Scene()
  const lamps = floorLamps(scene)
  const cutaways = wallCutaways()
  const annex = annexVisuals(node, rightPanels, lamps.add, cutaways.add)
  const workshop = workshopVisuals(
    requestDraw,
    workshopAsset?.scene,
    workshopProps?.scene,
  )
  cutaways.add([workshop.front], { x: 0, z: -1 }, insideWorkshop)
  cutaways.add([workshop.back], { x: 0, z: 1 }, insideWorkshop)
  cutaways.add([workshop.left], { x: -1, z: 0 }, insideWorkshop)
  cutaways.add([workshop.right], { x: 1, z: 0 }, insideWorkshop)
  scene.add(room, ring, annex.root, workshop.root, workshop.pavement)
  const studio = new RoomEnvironment()
  const pmrem = new PMREMGenerator(renderer)
  const reflections = pmrem.fromScene(studio, 0.12, 0.1, 100, { size: 64 })
  studio.dispose()
  pmrem.dispose()
  scene.environment = reflections.texture
  const ambient = new HemisphereLight(0xfff2e3, 0x9c8068, 0.84)
  scene.add(ambient)
  const sunlight = new DirectionalLight(0xffe4c6, 3.1)
  sunlight.position.set(-5, 8.6, -9)
  sunlight.target.position.set(0, 0, 1)
  sunlight.castShadow = true
  sunlight.shadow.mapSize.set(1536, 1536)
  sunlight.shadow.camera.left = -9
  sunlight.shadow.camera.right = 9
  sunlight.shadow.camera.top = 8
  sunlight.shadow.camera.bottom = -7
  sunlight.shadow.normalBias = 0.022
  sunlight.shadow.bias = -0.0002
  scene.add(sunlight, sunlight.target)

  const meshes: Object3D[] = []
  const bounceMaterials = new Map<
    MeshStandardMaterial,
    Map<number, MeshStandardMaterial>
  >()
  function withBounce(material: MeshStandardMaterial, channel: number) {
    const map = lightMaps[channel - 1]
    if (!map) return material
    let variants = bounceMaterials.get(material)
    if (!variants) {
      variants = new Map()
      bounceMaterials.set(material, variants)
    }
    const cached = variants.get(channel)
    if (cached) return cached
    const lit = material.clone()
    lit.lightMap = map
    lit.lightMapIntensity = 4.6
    variants.set(channel, lit)
    return lit
  }
  let bounceEnabled = true
  const liveShadows = [
    props.targets.laptop,
    props.targets.notebook,
    props.targets.charger,
  ]
  const interactives = new Map<Object3D, PropId>()
  const shelfBook = node('ShelfAtlas')
  const chairMeshes = new Map<Object3D, number>()
  const chairs = new Map<number, Object3D>()
  room.traverse((object) => {
    if (!(object instanceof Mesh)) return
    meshes.push(object)
    object.castShadow = true
    object.receiveShadow = true
    const channel: unknown =
      object.userData.irradianceUv ?? object.parent?.userData.irradianceUv
    const geometry: unknown = object.geometry
    const original: unknown = object.material
    if (
      typeof channel === 'number' &&
      (channel === 1 || channel === 2) &&
      geometry instanceof BufferGeometry &&
      geometry.hasAttribute(channel === 1 ? 'uv1' : 'uv2')
    ) {
      if (
        Array.isArray(original) &&
        original.every(
          (material): material is Material => material instanceof Material,
        )
      ) {
        object.material = original.map((material) =>
          material instanceof MeshStandardMaterial
            ? withBounce(material, channel)
            : material,
        )
      } else if (original instanceof MeshStandardMaterial) {
        object.material = withBounce(original, channel)
      }
    }
    const materials: unknown[] = Array.isArray(object.material)
      ? object.material
      : [object.material]
    for (const material of materials) {
      if (material instanceof MeshStandardMaterial && material.aoMap)
        material.aoMapIntensity = 0.58
    }
    for (let parent = object.parent; parent; parent = parent.parent) {
      const seatIndex: unknown = parent.userData.seatIndex
      if (typeof seatIndex === 'number') {
        chairMeshes.set(object, seatIndex)
        chairs.set(seatIndex, parent)
      }
      if (
        parent === visitor ||
        parent === catRoot ||
        (animated.has(parent) && !liveShadows.includes(parent))
      )
        object.castShadow = false
      if (parent === shelfBook) interactives.set(object, 'shelf')
      if (parent === props.carriedJournal) interactives.set(object, 'atlas')
      for (const id of propIds) {
        if (parent === targets[id]) interactives.set(object, id)
      }
      if (useDepthStreet && parent === exterior?.scene)
        object.castShadow = false
    }
  })

  cutaways.add([node('FrontPlaster')], { x: 0, z: -1 })
  cutaways.add([node('Back_plaster')], { x: 0, z: 1 })
  cutaways.add([node('Left_plaster')], { x: -1, z: 0 })
  cutaways.add([rightPanels.plaster], { x: 1, z: 0 })
  const cafeLamp = lamps.add(targets.lamp)
  const disposeNotebookCover = notebookCover(node('NotebookCover'))
  const breeze = windowBreeze(street)
  const firstNear = 0.035
  const first = new PerspectiveCamera(62, 1, firstNear, 64)
  first.rotation.order = 'YXZ'
  const pixel = new OrthographicCamera(-1, 1, 1, -1, 0.1, 60)
  const pixelBackground = new Color('#c2a783')
  const realisticBackground = new Color('#b7d1dc')
  // This field of view belongs to the visitor, so orbiting or zooming the room
  // does not change which nearby props the visitor can operate.
  const facingLimit = Math.cos(MathUtils.degToRad(60))
  const sightMeshes = meshes.filter((mesh) => {
    for (let parent: Object3D | null = mesh; parent; parent = parent.parent) {
      if (parent === visitor || parent === street || parent === ceiling)
        return false
    }
    return true
  })
  const sightRay = new Raycaster()
  const eye = new Vector3(Infinity, Infinity, Infinity)
  const sightPoint = new Vector3()
  const sightDirection = new Vector3()
  const sightResults = new Map<PropId | AnnexFixture, boolean>()
  const workshopMeshes: Object3D[] = []
  workshop.root.traverse((object) => {
    if (object instanceof Mesh) workshopMeshes.push(object)
  })
  let sceneMeshes: Object3D[] = meshes
  let sceneMeshesWithWorkshop = [...meshes, ...workshopMeshes]
  let sceneSightMeshes: Object3D[] = sightMeshes
  let sightPose = ''
  const ray = new Raycaster()
  const clearanceRay = new Raycaster()
  const down = new Vector3(0, -1, 0)
  const click = new Vector2()
  const annexGround = new Plane(new Vector3(0, 1, 0))
  const annexHit = new Vector3()
  const buildCamera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 60)
  let framedFloor: Annex['floor'] | undefined
  let roomBounds = measureRoom([])
  let activeCamera: PerspectiveCamera | OrthographicCamera = first
  let shadowPose = ''
  let seatBlend = 1
  let crouchBlend = 0
  const laptopFov = 51
  let laptopBlend = 0
  let televisionBlend = 0
  const televisionCenter = television.root.localToWorld(
    new Vector3(-0.035, 0.17, 0.19),
  )
  const televisionEye = television.root.localToWorld(
    new Vector3(-0.035, 0.4, 0.82),
  )
  const televisionViewingDistance = televisionEye.distanceTo(televisionCenter)
  const televisionDirection = televisionEye
    .clone()
    .sub(televisionCenter)
    .normalize()
  const televisionFraming = new Vector3()
  const televisionRotation = first.rotation.clone()
  first.position.copy(televisionEye)
  first.lookAt(televisionCenter)
  televisionRotation.copy(first.rotation)
  const screenView = new Vector3()
  const screenNormal = new Vector3()
  // The points sit just above small props so the supporting surface does not
  // block the ray. The door's point follows the moving door leaf.
  const sightOffsets: Record<
    Exclude<PropId, 'door'>,
    [number, number, number]
  > = {
    laptop: [0, 0.085, 0.16],
    television: [0, 0.17, 0],
    notebook: [0.1, 0.08, 0],
    charger: [-0.11, 0.019, -0.357],
    shelf: [0, 0.065, 0],
    journal: [0, 0.065, 0],
    water: [0, 0.12, 0],
    cat: [0, 0.19, 0],
    lamp: [0, 0, 0],
    coffee: [0, 0.075, 0],
    cup: [0, 0.085, 0],
    atlas: [0, 0.055, 0],
  }

  function targetOf(object: Object3D) {
    return interactives.get(object) ?? annex.fixture(object)
  }

  function clearSight(id: PropId | AnnexFixture, distance: number) {
    const cached = sightResults.get(id)
    if (cached !== undefined) return cached
    sightRay.set(eye, sightDirection.divideScalar(distance))
    sightRay.far = distance
    const obstacle = sightRay
      .intersectObjects(sceneSightMeshes, false)
      .find(({ object, face }) => {
        if (!(object instanceof Mesh) || !hittable(object)) return false
        if (targetOf(object) === id || cutaways.has(object)) return true
        const material: unknown = object.material
        const surface: unknown = Array.isArray(material)
          ? material[face?.materialIndex ?? 0]
          : material
        return (
          surface instanceof Material &&
          (!surface.transparent || surface.opacity >= 0.5)
        )
      })
    const clear = !obstacle || targetOf(obstacle.object) === id
    sightResults.set(id, clear)
    return clear
  }

  function updateEye(cafe: Cafe) {
    const { visitor } = cafe
    const { x, z } = position(visitor)
    const eyeHeight =
      visitor.kind === 'seated' ? layout.seat.eye : layout.stand.eye
    const y = eyeHeight - (cafe.crouched ? 0.72 : 0) + jumpHeight(cafe)
    if (eye.x !== x || eye.y !== y || eye.z !== z) {
      eye.set(x, y, z)
      sightResults.clear()
    }
  }

  function alignment(cafe: Cafe, direction: Vector3) {
    const horizontalDistance = Math.hypot(direction.x, direction.z)
    return horizontalDistance > 0.025
      ? (-direction.x * Math.sin(cafe.visitor.yaw) -
          direction.z * Math.cos(cafe.visitor.yaw)) /
          horizontalDistance
      : 1
  }

  function facingScore(cafe: Cafe, id: PropId) {
    updateEye(cafe)
    if (id === 'door') {
      targets.door.localToWorld(sightPoint.set(0.5, 1.38, 0))
    } else {
      const spot = isPlaceable(id)
        ? placed(cafe.props, id)
        : id === 'cat'
          ? cafe.leo
          : layout.props[id]
      if (!spot) return
      const [dx, dy, dz] = sightOffsets[id]
      sightPoint.set(spot.x + dx, spot.y + dy, spot.z + dz)
    }
    const direction = sightDirection.subVectors(sightPoint, eye)
    const score = alignment(cafe, direction)
    if (score < facingLimit) return
    const distance = direction.length()
    if (distance < 0.025 || clearSight(id, distance)) return score
  }

  function focused(cafe: Cafe, availableProps: Iterable<PropId>) {
    let best: PropId | undefined
    let alignment = -Infinity
    for (const id of availableProps) {
      const score = facingScore(cafe, id)
      if (score === undefined || score <= alignment) continue
      alignment = score
      best = id
    }
    return best
  }

  function reachableAnnexFixture(
    cafe: Cafe,
    fixture: AnnexFixture,
    object: Object3D,
  ) {
    const spot =
      fixture.kind === 'door' ? partitionSize(fixture.target) : object.position
    const distance = Math.hypot(spot.x - eye.x, spot.z - eye.z)
    if (distance > (fixture.kind === 'seat' ? 0.88 : 1.32)) return
    if (fixture.kind === 'seat' && cafe.visitor.kind === 'seated') return
    const point = annex.fixturePoint(fixture, object, sightPoint)
    const direction = sightDirection.subVectors(point, eye)
    const score = alignment(cafe, direction)
    const range = direction.length()
    if (range < 0.025 || clearSight(fixture, range))
      return { fixture, facing: score >= facingLimit, distance }
  }

  function canUseAnnex(cafe: Cafe, fixture: AnnexFixture) {
    updateEye(cafe)
    const object = annex.fixtures.get(fixture)
    return (
      object !== undefined &&
      reachableAnnexFixture(cafe, fixture, object) !== undefined
    )
  }

  function nearbyAnnex(cafe: Cafe) {
    updateEye(cafe)
    const nearby: NonNullable<ReturnType<typeof reachableAnnexFixture>>[] = []
    for (const [fixture, object] of annex.fixtures) {
      const reachable = reachableAnnexFixture(cafe, fixture, object)
      if (reachable) nearby.push(reachable)
    }
    return nearby.sort(
      (a, b) => Number(b.facing) - Number(a.facing) || a.distance - b.distance,
    )
  }

  function measureRoom(floor: Annex['floor']) {
    const left = -layout.room.width / 2
    let near = -layout.room.depth / 2
    let right = floor.length ? annexEdge + starterSize : annexEdge
    let far = floor.length ? starterFront + starterSize : layout.room.depth / 2
    for (const cell of floor) {
      const { x, z } = cellPoint(cell)
      right = Math.max(right, x + 0.5)
      near = Math.min(near, z - 0.5)
      far = Math.max(far, z + 0.5)
    }
    return {
      spanX: right - left,
      spanZ: far - near,
      midX: (right + left) / 2,
      midZ: (far + near) / 2,
    }
  }

  function initialBuildCamera(): BuildCamera {
    return {
      center: {
        x:
          annexEdge +
          (viewport.clientWidth < viewport.clientHeight ? 1.75 : 0.7),
        z: starterFront + 2,
      },
      orbit: Math.PI / 4,
      zoom: 1,
    }
  }

  function buildHalfHeight(aspect: number, zoom: number) {
    return Math.max(3.5, 3.2 / aspect) / zoom
  }

  function framePixel(
    camera: OrthographicCamera,
    orbit: number,
    center: Point,
    halfHeight: number,
    aspect: number,
  ) {
    camera.position.set(
      Math.sin(orbit) * 14 + center.x,
      0.92 + 14 / Math.SQRT2,
      -Math.cos(orbit) * 14 + center.z,
    )
    camera.lookAt(center.x, 0.92, center.z)
    camera.top = halfHeight
    camera.bottom = -halfHeight
    camera.left = -halfHeight * aspect
    camera.right = -camera.left
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  function frameBuilder(
    camera: OrthographicCamera,
    build: BuildCamera,
    aspect: number,
  ) {
    framePixel(
      camera,
      build.orbit,
      build.center,
      buildHalfHeight(aspect, build.zoom),
      aspect,
    )
  }

  function framePixelVisit(
    cafe: Cafe,
    p: Point,
    {
      orbit,
      aspect,
      x,
      z,
    }: { orbit: number; aspect: number; x: number; z: number },
  ) {
    const expanded = cafe.annex.floor.length > 0
    const zoomed = cafe.pixelZoom
    if (cafe.annex.floor !== framedFloor) {
      roomBounds = measureRoom(cafe.annex.floor)
      framedFloor = cafe.annex.floor
    }
    const { spanX, spanZ, midX, midZ } = roomBounds
    const extraHeight = expanded
      ? (Math.max(0, spanX - layout.room.width - starterSize) * Math.abs(x) +
          Math.max(
            0,
            spanZ - (starterFront + starterSize + layout.room.depth / 2),
          ) *
            Math.abs(z)) /
        (2 * Math.sqrt(3))
      : 0
    const halfHeight = zoomed
      ? 2.88
      : Math.max(4.38, 6.05 / Math.max(aspect, 0.93)) +
        (expanded ? 1.2 : 0) +
        extraHeight
    const projectedRoom = (spanX * Math.abs(z) + spanZ * Math.abs(x)) / 2
    const followLimit = Math.max(0, projectedRoom + 0.24 - halfHeight * aspect)
    const follow = MathUtils.clamp(
      (p.x - midX) * z - (p.z - midZ) * x,
      -followLimit,
      followLimit,
    )
    const center = {
      x: zoomed ? p.x : midX + z * follow,
      z: zoomed ? p.z : midZ - x * follow,
    }
    framePixel(pixel, orbit, center, halfHeight, aspect)
  }

  function draw(
    cafe: Cafe,
    now: number,
    dt: number,
    stride: number,
    reduce: boolean,
    buildPreview: BuildPreview | undefined,
  ) {
    const televisionMoving = television.update(now, dt, reduce)
    const retro = cafe.view === 'pixel'
    const width = viewport.clientWidth
    const height = viewport.clientHeight
    if (!width || !height) return { moving: false, wakeAt: Infinity }

    const tablet = tabletMode.matches
    selectDevice(tablet)
    screen.mesh.visible = !tablet || cafe.props.laptopOpen
    const density = retro
      ? Math.min(0.86, 560 / width)
      : Math.min(devicePixelRatio, 1.65)
    const bufferWidth = Math.floor(width * density)
    const bufferHeight = Math.floor(height * density)
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
      renderer.setSize(bufferWidth, bufferHeight, false)
    }

    const p = position(cafe.visitor)
    const inWorkshop = insideWorkshop(p)
    const outsideCafe = onStreet(p) || inWorkshop
    const shadowRight = outsideCafe ? 11.3 : 9
    if (sunlight.shadow.camera.right !== shadowRight) {
      sunlight.shadow.camera.right = shadowRight
      sunlight.shadow.camera.updateProjectionMatrix()
    }
    const workshopMonitor =
      cafe.screenFocus?.kind === 'workshop'
        ? cafe.screenFocus.monitor
        : undefined
    const focusedMonitor =
      workshopMonitor === undefined
        ? undefined
        : workshop.frames[workshopMonitor]
    workshop.showScreen(workshopMonitor)
    workshop.root.visible = !retro || (outsideCafe && !buildPreview)
    workshop.roof.visible = !retro || !inWorkshop
    workshop.pavement.visible = workshop.root.visible
    workshop.updateVisitor(
      cafe.workshopChairPositions,
      inWorkshop,
      cafe.workshopDoorAngle,
      cafe.workshopDoorOpen,
    )
    const safeMoving = workshop.updateSafe(cafe.workshopSafeOpen, dt, reduce)
    const seated = cafe.visitor.kind === 'seated'
    const targetPose = seated ? 1 : 0
    const elevation = jumpHeight(cafe)
    const targetCrouch = cafe.crouched ? 1 : 0
    const targetLaptop = cafe.screenFocus?.kind === 'laptop' ? 1 : 0
    const targetTelevision = cafe.screenFocus?.kind === 'television' ? 1 : 0
    const settleCamera = (from: number, to: number) =>
      reduce || Math.abs(to - from) < 0.004
        ? to
        : MathUtils.damp(from, to, 12, dt || 1 / 60)
    crouchBlend = settleCamera(crouchBlend, targetCrouch)
    laptopBlend = settleCamera(laptopBlend, targetLaptop)
    televisionBlend = settleCamera(televisionBlend, targetTelevision)
    seatBlend =
      reduce || Math.abs(targetPose - seatBlend) < 0.004
        ? targetPose
        : MathUtils.damp(seatBlend, targetPose, 14, dt || 1 / 60)
    visitor.visible = ring.visible = retro
    ring.position.set(p.x, 0.012, p.z)
    const cat = leo.update(cafe, now, dt, reduce)
    const hand = petHand(cafe.props)
    const pet =
      retro &&
      targetCrouch &&
      hand !== undefined &&
      cat.pet > 0 &&
      stride === 0 &&
      inReach(cafe, 'cat')
        ? {
            point: leo.petPoint(p.x, p.z, cat.backHeight, now),
            amount: cat.pet,
            side: hand,
            yaw: Math.atan2(p.x - cafe.leo.x, p.z - cafe.leo.z),
          }
        : undefined
    const avatarMoving = avatar.body(
      cafe.visitor,
      Boolean(cafe.crouched),
      Boolean(cafe.running),
      elevation,
      retro ? stride : 0,
      dt,
      reduce || !retro,
      pet,
    )
    const wind = breeze.update(now, !reduce && !cafe.screenFocus)
    const propsMoving = props.update(
      cafe,
      now,
      dt,
      reduce,
      retro
        ? {
            carry: avatar.carryHeight(),
            sip: avatar.sipHeight(),
            yaw: avatar.heading(),
          }
        : null,
    )
    if (retro) avatar.nod(props.tilt())
    const armsMoving =
      retro && avatar.arms(props.leftGrip(), props.rightGrip(), dt, reduce, pet)
    for (const [index, chair] of chairs) {
      const spot = cafe.chairPositions?.[index]
      if (spot) chair.position.set(spot.x, 0, spot.z)
    }

    ceiling.visible = !retro
    scene.background = retro ? pixelBackground : realisticBackground
    renderer.toneMappingExposure = retro ? 1.15 : 1.24
    ambient.intensity = retro ? 1.9 : irradiance ? 0.67 : 1.35
    scene.environmentIntensity = retro ? 0.16 : 0.22
    if (bounceEnabled === retro) {
      bounceEnabled = !retro
      for (const variants of bounceMaterials.values()) {
        for (const material of variants.values()) {
          material.lightMapIntensity = bounceEnabled ? 4.6 : 0
        }
      }
    }

    const orbit = buildPreview?.camera.orbit ?? cafe.orbit
    const x = Math.sin(orbit)
    const z = -Math.cos(orbit)
    if (retro) {
      const aspect = width / height
      if (buildPreview) frameBuilder(pixel, buildPreview.camera, aspect)
      else if (outsideCafe)
        framePixel(pixel, orbit, p, cafe.pixelZoom ? 2.88 : 5.35, aspect)
      else framePixelVisit(cafe, p, { orbit, aspect, x, z })
      activeCamera = pixel
    } else {
      first.position.set(
        p.x,
        MathUtils.lerp(layout.stand.eye, layout.seat.eye, seatBlend) -
          0.72 * crouchBlend +
          (reduce ? 0 : elevation),
        p.z,
      )
      if (laptopBlend > 0) {
        const { width: displayWidth, height: displayHeight } =
          screen.mesh.geometry.parameters
        // Keep the iPad status bar and Home gesture clear of the café HUD.
        const verticalFit = tablet ? Math.max(0.45, 1 - 136 / height) : 0.81
        const distance =
          Math.max(
            displayHeight / verticalFit,
            displayWidth / (width / height) / 0.91,
          ) /
          (2 * Math.tan(MathUtils.degToRad(laptopFov / 2)))
        screen.mesh.getWorldPosition(screenView)
        screen.mesh.getWorldDirection(screenNormal)
        screenView.addScaledVector(screenNormal, distance)
        first.position.lerp(screenView, laptopBlend)
      }
      const yaw = cafe.visitor.yaw
      const angle = Math.atan2(Math.sin(yaw), Math.cos(yaw))
      first.rotation.set(
        MathUtils.lerp(
          cafe.visitor.pitch,
          -Math.asin(screenNormal.y),
          laptopBlend,
        ),
        angle * (1 - laptopBlend),
        0,
      )
      const televisionFov = width / height < 1.1 ? 56 : 37
      const televisionDistance = Math.max(
        televisionViewingDistance,
        0.55 /
          (2 *
            Math.tan(MathUtils.degToRad(televisionFov / 2)) *
            (width / height)),
      )
      televisionFraming
        .copy(televisionCenter)
        .addScaledVector(televisionDirection, televisionDistance)
      first.position.lerp(televisionFraming, televisionBlend)
      first.rotation.x = MathUtils.lerp(
        first.rotation.x,
        televisionRotation.x,
        televisionBlend,
      )
      first.rotation.y = MathUtils.lerp(
        first.rotation.y,
        televisionRotation.y,
        televisionBlend,
      )
      first.aspect = width / height
      first.fov = MathUtils.lerp(
        width / height < 1.1 ? 85 : immersive ? 76 : 62,
        laptopFov,
        laptopBlend,
      )
      first.fov = MathUtils.lerp(first.fov, televisionFov, televisionBlend)
      first.near = firstNear
      if (focusedMonitor) {
        first.fov = 49
        const halfFrustum = Math.tan(MathUtils.degToRad(first.fov / 2))
        const distance =
          Math.max(
            focusedMonitor.frameHeight,
            focusedMonitor.frameWidth / first.aspect,
          ) /
          (2 * halfFrustum)
        first.position
          .copy(focusedMonitor.center)
          .addScaledVector(focusedMonitor.outward, distance)
        first.lookAt(focusedMonitor.center)
        first.near = Math.max(firstNear, distance - 0.48)
      }
      first.updateProjectionMatrix()
      activeCamera = first
    }
    if (retro) {
      toPixelCamera.origin.set(p.x, 1, p.z)
      pixel.getWorldDirection(toPixelCamera.direction).negate()
    }
    let treeVisibilityChanged = false
    for (const { tree, bounds } of trees) {
      const visible =
        !retro || !!buildPreview || !toPixelCamera.intersectsBox(bounds)
      if (tree.visible !== visible) treeVisibilityChanged = true
      tree.visible = visible
    }
    const annexState = annex.draw(cafe, buildPreview, !retro, dt, reduce)
    const wallShadowChanged = cutaways.update(retro ? { x, z } : undefined, p)
    if (annexState.changed) {
      const annexMeshes = annex.meshes()
      sceneMeshes = [...meshes, ...annexMeshes]
      sceneMeshesWithWorkshop = [...meshes, ...workshopMeshes, ...annexMeshes]
      sceneSightMeshes = [...sightMeshes, ...annexMeshes]
    }
    cafeLamp.set(cafe.props.lampOn)
    lamps.draw(p)

    const furniturePose = [
      tablet,
      props.doorAngle(),
      cafe.props.laptopOpen,
      props.notebookShadowPose(),
      cafe.props.pluggedIn,
      ...(cafe.chairPositions?.flatMap(({ x, z }) => [x, z]) ?? []),
    ].join()

    const nextShadowPose = [
      retro,
      outsideCafe,
      inWorkshop,
      cafe.workshopDoorAngle,
      workshop.safeAngle(),
      ...cafe.workshopChairPositions.flatMap(({ x, z }) => [x, z]),
      furniturePose,
    ].join()
    renderer.shadowMap.needsUpdate =
      annexState.changed ||
      annexState.doorChanged ||
      wallShadowChanged ||
      treeVisibilityChanged ||
      shadowPose !== nextShadowPose ||
      (!retro && propsMoving)
    shadowPose = nextShadowPose
    renderer.render(scene, activeCamera)
    screen.setPower(cafe.props.pluggedIn)
    screen.project(
      activeCamera,
      width,
      height,
      tablet ? cafe.props.laptopOpen : hinge.rotation.x !== 0,
      !!targetLaptop,
    )

    // Ignore distant animation and changes to the render camera when nearby
    // geometry has stayed put.
    const catIsNearby = Math.hypot(cafe.leo.x - p.x, cafe.leo.z - p.z) < 2.8
    const sightGeometryMoving = propsMoving || (catIsNearby && cat.moving)
    const coffee = placed(cafe.props, 'coffee')
    const cup = placed(cafe.props, 'cup')
    const book = placed(cafe.props, 'atlas')
    const nextSightPose = [
      furniturePose,
      cafe.props.water.kind,
      coffee?.x,
      coffee?.y,
      coffee?.z,
      cup?.x,
      cup?.y,
      cup?.z,
      cafe.props.shelfBook.kind,
      book?.x,
      book?.y,
      book?.z,
      catIsNearby,
      sightGeometryMoving,
    ].join()
    if (
      nextSightPose !== sightPose ||
      sightGeometryMoving ||
      annexState.changed ||
      annexState.doorChanged
    ) {
      sightPose = nextSightPose
      sightResults.clear()
    }

    return {
      workshopScreen: focusedMonitor?.project(
        first,
        canvas.getBoundingClientRect(),
      ),
      moving:
        televisionMoving ||
        safeMoving ||
        annexState.moving ||
        propsMoving ||
        cat.moving ||
        wind.moving ||
        avatarMoving ||
        armsMoving ||
        seatBlend !== targetPose ||
        crouchBlend !== targetCrouch ||
        laptopBlend !== targetLaptop ||
        televisionBlend !== targetTelevision,
      wakeAt: Math.min(
        cat.wakeAt,
        wind.wakeAt,
        !reduce &&
          !retro &&
          !cafe.screenFocus &&
          cafe.props.coffee.level !== 'empty' &&
          (!coffee || Math.hypot(p.x - coffee.x, p.z - coffee.z) < 1.6)
          ? now + 65
          : Infinity,
      ),
    }
  }

  function hittable(object: Object3D) {
    for (let parent: Object3D | null = object; parent; parent = parent.parent) {
      if (
        !parent.visible ||
        parent === props.carried ||
        props.flyingBooks.has(parent)
      )
        return false
    }
    return true
  }

  function firstHit(caster: Raycaster, placing = false) {
    return caster
      .intersectObjects(
        workshop.root.visible ? sceneMeshesWithWorkshop : sceneMeshes,
        false,
      )
      .find(
        ({ object }) =>
          cutaways.blocksPointer(object) &&
          hittable(object) &&
          !(placing && object.userData.placement_ignore),
      )
  }

  type PointerPosition = Pick<PointerEvent, 'clientX' | 'clientY'>

  function aim(event: PointerPosition) {
    const bounds = canvas.getBoundingClientRect()
    return click.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((event.clientY - bounds.top) / bounds.height) * 2,
    )
  }

  function pointerHit(event: PointerEvent) {
    ray.setFromCamera(aim(event), activeCamera)
    return firstHit(ray)?.object
  }

  type InteractionHit =
    | { kind: 'workshop' | 'workshop-door' | 'workshop-safe' }
    | { kind: 'target'; target: PropId | AnnexFixture }
    | { kind: 'chair'; index: number }

  function pick(
    event: PointerEvent,
    nearWorkshop: boolean,
  ): InteractionHit | undefined {
    const object = pointerHit(event)
    if (!object) return
    if (nearWorkshop && workshop.monitorFor(object) === 0)
      return { kind: 'workshop' }
    if (workshop.isDoorControl(object)) return { kind: 'workshop-door' }
    if (workshop.isSafeControl(object)) return { kind: 'workshop-safe' }
    const studioChair = workshop.chairFor(object)
    if (studioChair !== undefined)
      return {
        kind: 'chair',
        index:
          layout.windowChairs.length +
          layout.communalChairs.length +
          studioChair,
      }
    const target = targetOf(object)
    if (target) return { kind: 'target', target }
    const index = chairMeshes.get(object)
    if (index !== undefined) return { kind: 'chair', index }
  }

  function pickWorkshop(event: PointerEvent) {
    const object = pointerHit(event)
    return object ? workshop.monitorFor(object) : undefined
  }

  function aimBuild(
    camera: BuildCamera,
    event: PointerPosition,
    bounded: boolean,
  ) {
    const pointer = aim(event)
    if (bounded && (Math.abs(pointer.x) > 1 || Math.abs(pointer.y) > 1))
      return false
    const aspect = viewport.clientWidth / viewport.clientHeight
    frameBuilder(buildCamera, camera, aspect)
    ray.setFromCamera(pointer, buildCamera)
    return true
  }

  function pickBuildTarget(
    camera: BuildCamera,
    event: PointerEvent,
    tool: BuildTool,
  ) {
    if (!aimBuild(camera, event, true)) return
    if (tool === 'remove' || tool === 'rotate') {
      const cell = annex.pickFurniture(ray)
      if (cell !== undefined) return cell
    }
    if (tool === 'erase-wall') {
      const edge = annex.pickPartition(ray)
      if (edge !== undefined) return edge
    }
    const point = ray.ray.intersectPlane(annexGround, annexHit)
    if (point) return isEdgeTool(tool) ? edgeAt(point) : pointCell(point)
  }

  function buildGround(
    camera: BuildCamera,
    event: PointerPosition,
    bounded = true,
  ): Point | undefined {
    if (!aimBuild(camera, event, bounded)) return
    const hit = ray.ray.intersectPlane(annexGround, annexHit)
    return hit ? { x: hit.x, z: hit.z } : undefined
  }

  function offsetBuild(
    camera: BuildCamera,
    start: Point,
    end: Point,
  ): BuildCamera {
    const { center } = camera
    return {
      ...camera,
      center: {
        x: MathUtils.clamp(
          center.x + start.x - end.x,
          annexEdge + 0.5,
          annexEdge + annexSize - 0.5,
        ),
        z: MathUtils.clamp(
          center.z + start.z - end.z,
          annexFront + 0.5,
          annexFront + annexSize - 0.5,
        ),
      },
    }
  }

  function panBuild(
    camera: BuildCamera,
    from: PointerPosition,
    to: PointerPosition,
  ) {
    const start = buildGround(camera, from, false)
    const end = buildGround(camera, to, false)
    return start && end ? offsetBuild(camera, start, end) : camera
  }

  function zoomBuild(
    camera: BuildCamera,
    factor: number,
    at?: PointerPosition,
  ) {
    const zoom = MathUtils.clamp(camera.zoom * factor, 0.36, 2.8)
    if (zoom === camera.zoom) return camera
    const next = { ...camera, zoom }
    const start = at && buildGround(camera, at)
    const end = at && buildGround(next, at)
    return start && end ? offsetBuild(next, start, end) : next
  }

  function revealBuildPoint(camera: BuildCamera, point: Point) {
    const aspect = viewport.clientWidth / viewport.clientHeight
    frameBuilder(buildCamera, camera, aspect)
    const projected = annexHit.set(point.x, 0, point.z).project(buildCamera)
    return Math.abs(projected.x) > 0.8 ||
      projected.y < -0.48 ||
      projected.y > 0.78
      ? { ...camera, center: point }
      : camera
  }

  function useTelevision(event: PointerEvent) {
    ray.setFromCamera(aim(event), activeCamera)
    const hit = firstHit(ray)
    if (!hit || interactives.get(hit.object) !== 'television') return false
    if (!television.dialAction(hit.object)) television.togglePlayback()
    return true
  }

  function findPlacement(cafe: Cafe, item: Placeable, event?: PointerEvent) {
    const halfX = item === 'cup' ? 0.058 : 0.086
    const halfZ = item === 'atlas' ? 0.124 : 0.058
    const offsets = event
      ? [aim(event)]
      : [
          new Vector2(),
          ...[-0.25, 0.25, -0.5, 0.5].flatMap((y) =>
            [0, -0.22, 0.22, -0.44, 0.44].map((x) => new Vector2(x, y)),
          ),
        ]
    for (const offset of offsets) {
      ray.setFromCamera(offset, activeCamera)
      const hit = firstHit(ray, true)
      if (!hit?.object.userData.placement_surface || !hit.face) continue
      if (
        hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y <
        0.97
      )
        continue
      const spot = hit.point
      if (!canReachSurface(cafe, spot)) continue
      const footprint = [-1, -0.5, 0, 0.5, 1]
      const clear = footprint.every((x) =>
        footprint.every((z) => {
          clearanceRay.set(
            new Vector3(spot.x + x * halfX, spot.y + 0.33, spot.z + z * halfZ),
            down,
          )
          const ground = firstHit(clearanceRay, true)
          return (
            ground?.object === hit.object &&
            Math.abs(ground.point.y - spot.y) < 0.003
          )
        }),
      )
      if (clear) return spot
    }
  }

  const shaderWarmup = window.requestIdleCallback?.(() => {
    if (activeCamera === pixel) return
    void renderer.compileAsync(scene, pixel)
    void renderer.compileAsync(cutaways.warmup(), pixel, scene)
  })

  let workshopWarmed = false
  function warmWorkshop() {
    if (workshopWarmed || workshop.interior.visible) return
    workshopWarmed = true
    // Opening the door adds the studio lights to the shader programs.
    const workshopVisible = workshop.root.visible
    workshop.root.visible = true
    workshop.interior.visible = true
    try {
      void renderer.compileAsync(scene, activeCamera)
    } finally {
      workshop.interior.visible = false
      workshop.root.visible = workshopVisible
    }
  }

  function dispose() {
    if (shaderWarmup !== undefined) window.cancelIdleCallback(shaderWarmup)
    canvas.removeEventListener('webglcontextlost', onFailure)
    for (const map of lightMaps) map?.dispose()
    for (const variants of bounceMaterials.values()) {
      for (const material of variants.values()) material.dispose()
    }
    cutaways.dispose()
    screen.dispose()
    television.dispose()
    disposeNotebookCover?.()
    leo.dispose()
    breeze.dispose()
    annex.dispose()
    workshop.dispose()
    lamps.dispose()
    reflections.dispose()
    renderer.dispose()
    canvas.remove()
  }

  return {
    canvas,
    television,
    draw,
    pick,
    pickWorkshop,
    nearWorkshopSafe: workshop.nearSafe,
    warmWorkshop,
    updateWorkshopScreen: workshop.updateScreen,
    pickBuildTarget,
    buildGround,
    initialBuildCamera,
    panBuild,
    zoomBuild,
    revealBuildPoint,
    desktop: screen.frame,
    useTelevision,
    findPlacement,
    dispose,
    animate: (id: 'cat' | 'water', now: number) =>
      id === 'cat' ? leo.pet(now) : props.pour(now),
    turnNotebook: props.turnNotebook,
    sip: props.sip,
    canSee: (cafe: Cafe, id: PropId) => facingScore(cafe, id) !== undefined,
    canUseAnnex,
    focused,
    nearbyAnnex,
  }
}

import {
  type Camera,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoBlending,
  type Object3D,
  PlaneGeometry,
} from 'three'

export function laptopScreen(viewport: HTMLElement) {
  // Write transparent pixels only where the display passes the scene depth test.
  // The live document sits behind WebGL, including videos and cross-origin frames.
  const material = new MeshBasicMaterial({
    color: 0x000000,
    fog: false,
    toneMapped: false,
    transparent: true,
    opacity: 0,
    blending: NoBlending,
  })
  const mesh = new Mesh(new PlaneGeometry(0.353, 0.235 * 1.0177), material)
  function setMacDisplayPose() {
    mesh.rotation.x = Math.PI / 2
    mesh.position.set(0, -0.001, 0.13434)
  }
  setMacDisplayPose()
  const frame = document.createElement('iframe')
  frame.id = 'desktop'
  frame.title = 'MacBook'
  frame.src = './desktop.html'
  frame.style.visibility = 'hidden'
  frame.inert = true
  const transform = new Matrix4()
  const pixels = new Matrix4()
  const local = new Matrix4()
  const macDisplay = mesh.geometry
  const ipadDisplay = new PlaneGeometry(0.351, 0.262)
  let tablet = false
  function resize(width: number, height: number) {
    const { width: w, height: h } = mesh.geometry.parameters
    const cols = tablet
      ? 640
      : Math.min(
          1200,
          Math.max(660, Math.round(Math.min(width, (height * w) / h) * 0.85)),
        )
    const rows = Math.round((cols * h) / w)
    if (frame.width !== String(cols) || frame.height !== String(rows)) {
      frame.width = String(cols)
      frame.height = String(rows)
    }
    // Extend the HTML slightly beneath the bezel so texture filtering at
    // the WebGL cutout never samples the background of the café.
    const bleed = 1.008
    // Map the iframe's top-left pixel origin to the plane's centered Y-up coordinates.
    local
      .makeScale((w * bleed) / cols, (-h * bleed) / rows, 1)
      .setPosition(-w / 2, h / 2, 0)
    pixels
      .makeScale(width / 2, -height / 2, 1)
      .setPosition(width / 2, height / 2, 0)
  }
  resize(viewport.clientWidth, viewport.clientHeight)
  viewport.prepend(frame)
  let pluggedIn = false
  const sendPower = () =>
    frame.contentWindow?.postMessage(
      { type: 'cafe-power', pluggedIn },
      location.origin,
    )
  const onMessage = (event: MessageEvent<unknown>) => {
    if (
      event.origin === location.origin &&
      event.source === frame.contentWindow &&
      event.data === 'desktop-ready'
    )
      sendPower()
  }
  window.addEventListener('message', onMessage)
  frame.addEventListener('load', sendPower)
  let lastTransform: Matrix4 | undefined
  function project(
    camera: Camera,
    width: number,
    height: number,
    lidVisible: boolean,
    focused: boolean,
  ) {
    if (frame.inert === focused) {
      frame.inert = !focused
      if (!focused) {
        frame.contentDocument
          ?.querySelectorAll<HTMLMediaElement>('video,audio')
          .forEach((media) => media.pause())
      }
    }
    const visibility = lidVisible ? 'visible' : 'hidden'
    if (frame.style.visibility !== visibility)
      frame.style.visibility = visibility
    if (!lidVisible) return
    resize(width, height)
    transform
      .copy(pixels)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(mesh.matrixWorld)
      .multiply(local)
    // Preserve perspective division but flatten CSS depth behind the WebGL canvas.
    const m = transform.elements
    m[2] = m[6] = m[14] = 0
    m[10] = 1
    if (lastTransform?.equals(transform)) return
    frame.style.transform = 'matrix3d(' + m.join(',') + ')'
    lastTransform ??= new Matrix4()
    lastTransform.copy(transform)
  }
  return {
    mesh,
    frame,
    setDevice(next: boolean, ipad: Object3D, hinge: Object3D) {
      if (tablet === next) return
      tablet = next
      frame.title = tablet ? 'iPad' : 'MacBook'
      mesh.geometry = tablet ? ipadDisplay : macDisplay
      if (tablet) {
        ipad.add(mesh)
        mesh.rotation.x = -Math.PI / 6
        mesh.position.set(-0.0325, 0.1326, 0.0308)
      } else {
        hinge.add(mesh)
        setMacDisplayPose()
      }
    },
    setPower(value: boolean) {
      if (pluggedIn === value) return
      pluggedIn = value
      sendPower()
    },
    project,
    dispose() {
      window.removeEventListener('message', onMessage)
      frame.remove()
      macDisplay.dispose()
      ipadDisplay.dispose()
      material.dispose()
    },
  }
}

import {
  type Camera,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoBlending,
  PlaneGeometry,
} from 'three'

export function laptopScreen(viewport: HTMLElement) {
  // Write transparent pixels only where the display passes the scene depth test.
  // The live document sits behind WebGL, including videos and cross-origin frames.
  const material = new MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    blending: NoBlending,
  })
  const mesh = new Mesh(new PlaneGeometry(0.353, 0.235 * 1.0177), material)
  mesh.rotation.x = Math.PI / 2
  mesh.position.set(0, -0.001, 0.13434)
  const frame = document.createElement('iframe')
  frame.id = 'desktop'
  frame.title = 'MacBook'
  frame.hidden = true
  frame.inert = true
  viewport.prepend(frame)
  const transform = new Matrix4()
  const pixels = new Matrix4()
  const local = new Matrix4()
  const { width: w, height: h } = mesh.geometry.parameters
  let lastTransform: Matrix4 | undefined
  function project(
    camera: Camera,
    width: number,
    height: number,
    open: boolean,
    focused: boolean,
  ) {
    if (!open) {
      if (!frame.hidden) {
        frame.hidden = true
        frame.removeAttribute('src')
      }
      return
    }
    if (frame.hidden) {
      frame.src = './desktop.html'
      frame.hidden = false
    }
    if (frame.inert === focused) {
      frame.inert = !focused
      if (!focused) frame.src = './desktop.html'
    }
    const cols = Math.min(
      1200,
      Math.max(660, Math.round(Math.min(width, (height * w) / h) * 0.85)),
    )
    const rows = Math.round((cols * h) / w)
    if (frame.width !== String(cols)) {
      frame.width = String(cols)
      frame.height = String(rows)
    }
    // Map the iframe's top-left pixel origin to the plane's centered Y-up coordinates.
    local.makeScale(w / cols, -h / rows, 1).setPosition(-w / 2, h / 2, 0)
    pixels
      .makeScale(width / 2, -height / 2, 1)
      .setPosition(width / 2, height / 2, 0)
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
    project,
    dispose() {
      frame.remove()
      mesh.geometry.dispose()
      material.dispose()
    },
  }
}

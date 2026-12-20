import { type GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

let brotliDecoder: typeof import('brotli-dec-wasm').default | undefined

export async function loadModel(loader: GLTFLoader, url: string) {
  const response = await fetch(url)
  if (!response.ok)
    throw new Error(`Could not load model (${response.status}): ${url}`)
  const brotli = url.endsWith('.glbbr')
  let decoder: DecompressionStream | undefined
  if (response.body && typeof DecompressionStream === 'function') {
    try {
      // The DOM types omit the newer Brotli format.
      const format = (brotli ? 'brotli' : 'gzip') as CompressionFormat
      decoder = new DecompressionStream(format)
    } catch (error) {
      if (!(error instanceof TypeError)) throw error
    }
  }
  if (decoder && response.body) {
    const stream = response.body.pipeThrough(decoder)
    return loader.parseAsync(await new Response(stream).arrayBuffer(), '')
  }
  const compressed = new Uint8Array(await response.arrayBuffer())
  if (brotli) {
    brotliDecoder ??= import('brotli-dec-wasm').then((module) => module.default)
    const { decompress } = await brotliDecoder
    return loader.parseAsync(Uint8Array.from(decompress(compressed)).buffer, '')
  }
  const { gunzipSync } = await import('three/addons/libs/fflate.module.js')
  return loader.parseAsync(Uint8Array.from(gunzipSync(compressed)).buffer, '')
}

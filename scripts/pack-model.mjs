import { readFileSync, writeFileSync } from 'node:fs'
import { brotliCompressSync, brotliDecompressSync } from 'node:zlib'

// Blender exports some identical vertex/UV buffers more than once.
function shareBuffers(glb) {
  const jsonLength = glb.readUInt32LE(12)
  const model = JSON.parse(glb.toString('utf8', 20, 20 + jsonLength))
  const data = glb.subarray(28 + jsonLength)
  const offsets = new Map()
  const chunks = []
  let length = 0
  for (const view of model.bufferViews) {
    const start = view.byteOffset ?? 0
    const bytes = data.subarray(start, start + view.byteLength)
    const key = bytes.toString('base64')
    if (!offsets.has(key)) {
      offsets.set(key, length)
      const padding = (4 - (bytes.length % 4)) % 4
      chunks.push(bytes, Buffer.alloc(padding))
      length += bytes.length + padding
    }
    view.byteOffset = offsets.get(key)
  }
  model.buffers[0].byteLength = length
  const json = Buffer.from(JSON.stringify(model))
  const paddedJsonLength = (json.length + 3) & ~3
  const header = Buffer.from(glb.subarray(0, 20))
  header.writeUInt32LE(28 + paddedJsonLength + length, 8)
  header.writeUInt32LE(paddedJsonLength, 12)
  const binaryHeader = Buffer.from(
    glb.subarray(20 + jsonLength, 28 + jsonLength),
  )
  binaryHeader.writeUInt32LE(length)
  return Buffer.concat([
    header,
    json,
    Buffer.alloc(paddedJsonLength - json.length, 0x20),
    binaryHeader,
    ...chunks,
  ])
}

const [source, output] = process.argv.slice(2)
if (!source || !output)
  throw new Error('Usage: node scripts/pack-model.mjs INPUT OUTPUT')
const input = readFileSync(source)
writeFileSync(
  output,
  source.endsWith('.glbbr')
    ? brotliDecompressSync(input)
    : brotliCompressSync(shareBuffers(input)),
)

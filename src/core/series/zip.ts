// Minimal .zip reader (stored and deflate entries) using the browser's DecompressionStream. Runs offline.

export interface ZipEntry {
  name: string
  data: Uint8Array
}

async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** Reads the files of a .zip archive. `accept` filters by name before decompressing. */
export async function readZip(buffer: ArrayBuffer, accept: (name: string) => boolean = () => true): Promise<ZipEntry[]> {
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  // End of central directory: signature 0x06054b50, searched from the end (a comment may follow it).
  let eocd = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('Arquivo .zip inválido.')
  const count = view.getUint16(eocd + 10, true)
  let p = view.getUint32(eocd + 16, true)
  const entries: ZipEntry[] = []
  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new Error('Arquivo .zip inválido.')
    const flags = view.getUint16(p + 8, true)
    const method = view.getUint16(p + 10, true)
    const compressedSize = view.getUint32(p + 20, true)
    const nameLen = view.getUint16(p + 28, true)
    const extraLen = view.getUint16(p + 30, true)
    const commentLen = view.getUint16(p + 32, true)
    const localOffset = view.getUint32(p + 42, true)
    const nameBytes = bytes.subarray(p + 46, p + 46 + nameLen)
    const name = new TextDecoder(flags & 0x800 ? 'utf-8' : 'windows-1252').decode(nameBytes)
    p += 46 + nameLen + extraLen + commentLen
    if (name.endsWith('/') || !accept(name)) continue
    const localNameLen = view.getUint16(localOffset + 26, true)
    const localExtraLen = view.getUint16(localOffset + 28, true)
    const start = localOffset + 30 + localNameLen + localExtraLen
    const raw = bytes.subarray(start, start + compressedSize)
    if (method === 0) entries.push({ name, data: raw.slice() })
    else if (method === 8) entries.push({ name, data: await inflateRaw(raw) })
    // Other methods (rare) are skipped.
  }
  return entries
}

/** File name without folders. */
export function baseName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path
}

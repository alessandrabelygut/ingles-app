import { describe, expect, it } from 'vitest'
import { baseName, readZip } from './zip'

async function deflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** Builds a small zip in memory (stored and deflated files). */
async function makeZip(files: { name: string; text: string; deflate: boolean }[]): Promise<ArrayBuffer> {
  const enc = new TextEncoder()
  const locals: Uint8Array[] = []
  const centrals: Uint8Array[] = []
  let offset = 0
  for (const f of files) {
    const name = enc.encode(f.name)
    const plain = enc.encode(f.text)
    const data = f.deflate ? await deflateRaw(plain) : plain
    const local = new Uint8Array(30 + name.length + data.length)
    const lv = new DataView(local.buffer)
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(6, 0x800, true); lv.setUint16(8, f.deflate ? 8 : 0, true)
    lv.setUint32(18, data.length, true); lv.setUint32(22, plain.length, true); lv.setUint16(26, name.length, true)
    local.set(name, 30); local.set(data, 30 + name.length)
    const central = new Uint8Array(46 + name.length)
    const cv = new DataView(central.buffer)
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(8, 0x800, true); cv.setUint16(10, f.deflate ? 8 : 0, true)
    cv.setUint32(20, data.length, true); cv.setUint32(24, plain.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true)
    central.set(name, 46)
    locals.push(local); centrals.push(central); offset += local.length
  }
  const cdSize = centrals.reduce((s, c) => s + c.length, 0)
  const end = new Uint8Array(22)
  const ev = new DataView(end.buffer)
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true)
  ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true)
  const all = [...locals, ...centrals, end]
  const out = new Uint8Array(all.reduce((s, a) => s + a.length, 0))
  let p = 0
  for (const a of all) { out.set(a, p); p += a.length }
  return out.buffer
}

describe('readZip', () => {
  it('reads stored and deflated entries and filters by name', async () => {
    const zip = await makeZip([
      { name: 'Show S01E01 Pilot.srt', text: '1\n00:00:01,000 --> 00:00:02,000\nHello.', deflate: true },
      { name: 'readme.txt', text: 'skip me', deflate: false },
      { name: 'sub/Show S01E02.srt', text: 'plain', deflate: false },
    ])
    const entries = await readZip(zip, (n) => n.endsWith('.srt'))
    expect(entries.map((e) => baseName(e.name))).toEqual(['Show S01E01 Pilot.srt', 'Show S01E02.srt'])
    expect(new TextDecoder().decode(entries[0].data)).toContain('Hello.')
    expect(new TextDecoder().decode(entries[1].data)).toBe('plain')
  })
  it('rejects files that are not zips', async () => {
    await expect(readZip(new Uint8Array(40).buffer)).rejects.toThrow()
  })
})

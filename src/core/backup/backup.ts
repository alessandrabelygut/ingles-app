// Backup format: one JSON file with every table, settings and recordings (base64).

export const BACKUP_VERSION = 1

export interface SerializedBlob {
  __blob: true
  type: string
  base64: string
}

export interface BackupFile {
  app: 'ingles-app'
  version: number
  exportedAt: string
  settings: unknown
  tables: Record<string, unknown[]>
}

function toBase64(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** Replaces Blob values (recordings) with base64 objects so the row becomes plain JSON. */
export async function serializeRow(row: Record<string, unknown>): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) {
    out[k] = v instanceof Blob ? ({ __blob: true, type: v.type, base64: toBase64(new Uint8Array(await v.arrayBuffer())) } satisfies SerializedBlob) : v
  }
  return out
}

export function deserializeRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) {
    const b = v as SerializedBlob | null
    out[k] = b && typeof b === 'object' && b.__blob ? new Blob([fromBase64(b.base64)], { type: b.type }) : v
  }
  return out
}

export function validateBackup(data: unknown, knownTables: string[]): BackupFile {
  const f = data as BackupFile
  if (!f || f.app !== 'ingles-app' || typeof f.tables !== 'object') throw new Error('Este arquivo não é um backup do app.')
  if (f.version > BACKUP_VERSION) throw new Error('Backup feito por uma versão mais nova do app.')
  for (const name of Object.keys(f.tables)) {
    if (!knownTables.includes(name)) throw new Error(`Tabela desconhecida no backup: ${name}`)
    if (!Array.isArray(f.tables[name])) throw new Error(`Tabela inválida no backup: ${name}`)
  }
  return f
}

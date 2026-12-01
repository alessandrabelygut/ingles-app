import { BACKUP_VERSION, deserializeRow, serializeRow, validateBackup, type BackupFile } from '../core/backup/backup'
import { loadSettings, saveSettings, type Settings } from '../settings'
import { db, type AppDB } from './schema'

export async function exportBackup(database: AppDB = db, settings: unknown = loadSettings()): Promise<BackupFile> {
  const tables: Record<string, unknown[]> = {}
  for (const table of database.tables) {
    const rows = (await table.toArray()) as Record<string, unknown>[]
    tables[table.name] = await Promise.all(rows.map(serializeRow))
  }
  return { app: 'ingles-app', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), settings, tables }
}

/** Replaces all local data with the backup content. */
export async function importBackup(data: unknown, database: AppDB = db, applySettings = true) {
  const file = validateBackup(data, database.tables.map((t) => t.name))
  await database.transaction('rw', database.tables, async () => {
    for (const table of database.tables) {
      await table.clear()
      const rows = (file.tables[table.name] ?? []).map((r) => deserializeRow(r as Record<string, unknown>))
      if (rows.length) await table.bulkAdd(rows)
    }
  })
  if (applySettings && file.settings) saveSettings({ ...loadSettings(), ...(file.settings as Partial<Settings>) })
}

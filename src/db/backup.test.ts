import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { units } from '../content'
import { exportBackup, importBackup } from './backup'
import { completeLesson } from './repo'
import { AppDB } from './schema'

describe('backup', () => {
  it('round-trips progress, cards and recordings through JSON', async () => {
    const src = new AppDB('bk-src-' + Math.random())
    await completeLesson(units[0], units[0].lessons[0], 1, 1000, src)
    await src.missionAttempts.add({ id: 'a', missionId: 'm', level: 'B1', checklist: [true], completedAt: 1, audio: new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/webm' }) })
    const json = JSON.parse(JSON.stringify(await exportBackup(src, { voice: 'en-GB' })))

    const dst = new AppDB('bk-dst-' + Math.random())
    await dst.cards.add({ id: 'stale', origin: 'document', deckId: 'd', front: 'x', sentence: 'x', back: 'x', ef: 2.5, interval: 0, reps: 0, due: 0, createdAt: 0 })
    await importBackup(json, dst, false)
    expect(await dst.cards.count()).toBe(await src.cards.count())
    expect(await dst.cards.get('stale')).toBeUndefined()
    expect(await dst.lessonProgress.count()).toBe(1)
    const audio = (await dst.missionAttempts.get('a'))!.audio!
    expect(audio.type).toBe('audio/webm')
    expect([...new Uint8Array(await audio.arrayBuffer())]).toEqual([1, 2, 3])
    await src.delete(); await dst.delete()
  })

  it('rejects files that are not backups', async () => {
    const db = new AppDB('bk-x-' + Math.random())
    await expect(importBackup({ hello: 1 }, db, false)).rejects.toThrow('não é um backup')
    await db.delete()
  })
})

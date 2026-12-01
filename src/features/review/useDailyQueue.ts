import { useLiveQuery } from 'dexie-react-hooks'
import { buildQueue } from '../../core/srs/queue'
import { todayKey } from '../../db/repo'
import { db, type CardRecord } from '../../db/schema'
import { loadSettings } from '../../settings'

/** Today's unified queue (course + document cards). Undefined while loading. */
export function useDailyQueue(): CardRecord[] | undefined {
  return useLiveQuery(async () => {
    const [cards, log] = await Promise.all([db.cards.toArray(), db.dailyLog.get(todayKey())])
    return buildQueue(cards, Date.now(), loadSettings().newCardsPerDay, log?.newIntroduced ?? 0)
  }, [])
}

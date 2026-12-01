import { useLiveQuery } from 'dexie-react-hooks'
import { getLevelState, levelSnapshot, type LevelSnapshot } from '../../db/level'

export function useLevelSnapshot(): LevelSnapshot | undefined {
  return useLiveQuery(async () => {
    const state = await getLevelState()
    return levelSnapshot(state?.current ?? 'B1')
  }, [])
}

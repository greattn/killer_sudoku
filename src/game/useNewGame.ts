import { useCallback, useState } from 'react'
import type { Difficulty } from '../puzzle/types'
import { randomPuzzle } from './library'
import { isOver, useGame } from './store'

/** Bắt đầu ván mới ở độ khó cho trước, hỏi lại nếu đang chơi dở. */
export function useNewGame() {
  const [loading, setLoading] = useState(false)

  const start = useCallback(async (difficulty: Difficulty, { confirm = true } = {}) => {
    const state = useGame.getState()
    const { puzzle, values, completed, load } = state
    const inProgress = puzzle && !isOver(state) && values.some((v, i) => v && !puzzle.givens[i])
    if (confirm && inProgress && !window.confirm('Bỏ ván đang chơi và bắt đầu ván mới?')) return

    setLoading(true)
    try {
      const played = new Set(completed)
      if (puzzle) played.add(puzzle.id)
      load(await randomPuzzle(difficulty, played))
    } finally {
      setLoading(false)
    }
  }, [])

  return { start, loading }
}

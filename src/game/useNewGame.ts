import { useCallback, useState } from 'react'
import type { Difficulty, Puzzle } from '../puzzle/types'
import { puzzleByNumber, randomPuzzle } from './library'
import { isOver, useGame } from './store'

type Options = { confirm?: boolean }

/** Bắt đầu ván mới (ngẫu nhiên hoặc theo số ván), hỏi lại nếu đang chơi dở. */
export function useNewGame() {
  const [loading, setLoading] = useState(false)

  /** Lấy đề rồi nạp vào. Trả về false nếu không có đề hoặc người chơi huỷ. */
  const begin = useCallback(async (getPuzzle: () => Promise<Puzzle | null>, { confirm = true }: Options) => {
    setLoading(true)
    try {
      const next = await getPuzzle()
      if (!next) return false
      const state = useGame.getState()
      const { puzzle, values } = state
      const switching = puzzle?.id !== next.id
      const inProgress = puzzle && !isOver(state) && values.some((v, i) => v && !puzzle.givens[i])
      if (confirm && switching && inProgress && !window.confirm('Bỏ ván đang chơi và bắt đầu ván mới?')) {
        return true
      }
      state.load(next)
      return true
    } finally {
      setLoading(false)
    }
  }, [])

  const start = useCallback(
    (difficulty: Difficulty, options: Options = {}) =>
      begin(() => {
        const { puzzle, completed } = useGame.getState()
        const played = new Set(completed)
        if (puzzle) played.add(puzzle.id)
        return randomPuzzle(difficulty, played)
      }, options),
    [begin],
  )

  /** Chuyển tới "Ván #n" của độ khó cho trước. Trả về false nếu không có ván số đó. */
  const goTo = useCallback(
    (difficulty: Difficulty, n: number, options: Options = {}) =>
      begin(() => puzzleByNumber(difficulty, n), options),
    [begin],
  )

  return { start, goTo, loading }
}

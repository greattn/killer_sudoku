import { validatePuzzle } from './cages.ts'
import type { Difficulty, Puzzle } from './types.ts'

/** Dạng dữ liệu của API sudoku.com (/api/v2/killer/<level>/app_start). */
export type ApiPuzzle = {
  id: number
  mission: string
  solution: string
  win_rate?: number
  cages: number[][]
}

/** Chuyển dữ liệu API sang định dạng của app. API không gửi tổng cage nên tính từ đáp án. */
export function fromApi(raw: ApiPuzzle, difficulty: Difficulty): Puzzle {
  const solution = [...raw.solution].map(Number)
  const puzzle: Puzzle = {
    id: `${difficulty}-${raw.id}`,
    name: `Ván #${raw.id}`,
    difficulty,
    givens: [...raw.mission].map(Number),
    solution,
    cages: raw.cages.map((cells) => {
      const sorted = [...cells].sort((a, b) => a - b)
      return { cells: sorted, sum: sorted.reduce((s, i) => s + solution[i], 0) }
    }),
  }
  validatePuzzle(puzzle)
  return puzzle
}

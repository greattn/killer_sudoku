import type { Cage, Difficulty, Puzzle } from './types.ts'

/**
 * Định dạng file bộ đề (src/puzzle/packs/<độ khó>.json), do scripts/generate.ts sinh ra.
 * Mỗi cage ghi gọn thành [tổng, ô, ô, ...].
 */
export type PackPuzzle = {
  id: string
  solution: string
  cages: number[][]
  technique: number
  guesses: number
}

export type Pack = {
  version: 1
  difficulty: Difficulty
  seed: number
  puzzles: PackPuzzle[]
}

export const encodeCages = (cages: readonly Cage[]): number[][] => cages.map((c) => [c.sum, ...c.cells])

export const decodeCages = (cages: readonly number[][]): Cage[] =>
  cages.map(([sum, ...cells]) => ({ sum, cells }))

export function puzzleFromPack(p: PackPuzzle, difficulty: Difficulty, index: number): Puzzle {
  return {
    id: p.id,
    name: `Ván #${index + 1}`,
    difficulty,
    givens: new Array<number>(81).fill(0),
    cages: decodeCages(p.cages),
    solution: [...p.solution].map(Number),
  }
}

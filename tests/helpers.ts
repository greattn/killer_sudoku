import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Cage } from '../src/puzzle/types.ts'

export const root = join(import.meta.dirname, '..')

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(join(root, path), 'utf8')) as T
}

/** Ván mẫu lấy từ API sudoku.com, đã tính tổng cage từ đáp án. */
export function sudokuComSample(): { solution: number[]; cages: Cage[] } {
  const raw = readJson<{ solution: string; cages: number[][] }>('tests/fixtures/sudoku-com-expert-362.json')
  const solution = [...raw.solution].map(Number)
  const cages = raw.cages.map((cells) => ({ cells, sum: cells.reduce((s, i) => s + solution[i], 0) }))
  return { solution, cages }
}

export const NEIGHBORS = (i: number) =>
  [i - 9, i + 9, i % 9 ? i - 1 : -1, i % 9 < 8 ? i + 1 : -1].filter((j) => j >= 0 && j < 81)

export function isConnected(cells: readonly number[]): boolean {
  const set = new Set(cells)
  const seen = new Set([cells[0]])
  const queue = [cells[0]]
  while (queue.length) {
    for (const j of NEIGHBORS(queue.pop()!)) {
      if (set.has(j) && !seen.has(j)) {
        seen.add(j)
        queue.push(j)
      }
    }
  }
  return seen.size === set.size
}

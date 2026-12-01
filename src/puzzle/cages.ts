import { CELLS } from './grid.ts'
import type { Puzzle } from './types.ts'

const cache = new WeakMap<Puzzle, Int8Array>()

/** Bảng tra: ô → chỉ số cage chứa nó. */
export function cageIndexOf(puzzle: Puzzle): Int8Array {
  let map = cache.get(puzzle)
  if (!map) {
    map = new Int8Array(CELLS).fill(-1)
    puzzle.cages.forEach((cage, k) => {
      for (const i of cage.cells) map![i] = k
    })
    cache.set(puzzle, map)
  }
  return map
}

/** Các ô cùng cage với ô i (không gồm chính nó). */
export function cageMates(puzzle: Puzzle, i: number): number[] {
  const k = cageIndexOf(puzzle)[i]
  return k < 0 ? [] : puzzle.cages[k].cells.filter((j) => j !== i)
}

/** Kiểm tra cấu trúc đề: các cage phủ đủ 81 ô, mỗi ô đúng một lần, tổng khớp đáp án. */
export function validatePuzzle(puzzle: Puzzle): void {
  if (puzzle.solution.length !== CELLS || puzzle.givens.length !== CELLS) {
    throw new Error(`Đề ${puzzle.id}: cần đúng ${CELLS} ô`)
  }
  const seen = new Array<boolean>(CELLS).fill(false)
  for (const cage of puzzle.cages) {
    let sum = 0
    for (const i of cage.cells) {
      if (seen[i]) throw new Error(`Đề ${puzzle.id}: ô ${i} nằm trong nhiều cage`)
      seen[i] = true
      sum += puzzle.solution[i]
    }
    if (sum !== cage.sum) throw new Error(`Đề ${puzzle.id}: tổng cage [${cage.cells}] không khớp`)
  }
  const missing = seen.findIndex((s) => !s)
  if (missing >= 0) throw new Error(`Đề ${puzzle.id}: ô ${missing} không thuộc cage nào`)
}

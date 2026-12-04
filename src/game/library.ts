import { type Pack, puzzleFromPack } from '../puzzle/pack.ts'
import type { Difficulty, Puzzle } from '../puzzle/types.ts'

// Mỗi bộ đề được tách thành một file JS riêng, chỉ tải khi cần.
const loaders = import.meta.glob<Pack>('../puzzle/packs/*.json', { import: 'default' })
const cache = new Map<Difficulty, Promise<Puzzle[]>>()

export function loadPack(difficulty: Difficulty): Promise<Puzzle[]> {
  let pending = cache.get(difficulty)
  if (!pending) {
    const load = loaders[`../puzzle/packs/${difficulty}.json`]
    if (!load) return Promise.reject(new Error(`Không có bộ đề ${difficulty}`))
    pending = load().then((pack) => pack.puzzles.map((p, i) => puzzleFromPack(p, difficulty, i)))
    cache.set(difficulty, pending)
  }
  return pending
}

/** Đề "Ván #n" (đánh số từ 1 theo thứ tự trong bộ đề), hoặc null nếu không có. */
export async function puzzleByNumber(difficulty: Difficulty, n: number): Promise<Puzzle | null> {
  if (!Number.isInteger(n) || n < 1) return null
  return (await loadPack(difficulty))[n - 1] ?? null
}

/** Chọn ngẫu nhiên một đề chưa chơi. Nếu đã chơi hết thì chọn trong toàn bộ (trừ `exclude`). */
export async function randomPuzzle(difficulty: Difficulty, played: ReadonlySet<string>): Promise<Puzzle> {
  const all = await loadPack(difficulty)
  const fresh = all.filter((p) => !played.has(p.id))
  const pool = fresh.length ? fresh : all
  return pool[Math.floor(Math.random() * pool.length)]
}

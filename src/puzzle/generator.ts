import { CELLS, boxOf, colOf, rowOf } from './grid.ts'
import { type Rng, pick, shuffle, weighted } from './random.ts'
import { type Technique, gradeTechnique, solve } from './solver.ts'
import type { Cage, Difficulty } from './types.ts'

/**
 * Tạo đề Killer Sudoku:
 *   1. Sinh ngẫu nhiên một lưới Sudoku hoàn chỉnh.
 *   2. Chia lưới thành các cage liền nhau, không lặp số, kích thước theo độ khó.
 *   3. Chạy bộ giải. Nếu có nhiều hơn một nghiệm, lấy một ô mà hai nghiệm khác
 *      nhau, tách nó khỏi cage (ghép sang cage bên cạnh hoặc để thành cage một ô),
 *      rồi kiểm tra lại cho tới khi chỉ còn một nghiệm.
 *   4. Chấm độ khó theo kỹ thuật cần dùng (xem gradeTechnique) và số cage.
 *      Nếu không khớp độ khó yêu cầu thì tạo lại.
 */

export type DifficultyProfile = {
  /** sizeWeights[n]: trọng số chọn cage n ô. */
  sizeWeights: readonly number[]
  maxSize: number
  /** Kỹ thuật cần dùng: 0 chỉ trong cage, 1 cần quy tắc 45, 2 phải đoán. */
  technique: Technique
  /** Số cage tối đa (ít cage hơn, mỗi cage lớn hơn, thì khó hơn). */
  maxCages: number
  /** Số lần đoán tối đa của bộ giải, tránh đề quá khó với người chơi. */
  maxGuesses: number
  /** Số lần đoán tối thiểu, để mức cao nhất thật sự khó hơn mức dưới. Mặc định 0. */
  minGuesses?: number
}

// Mốc so sánh: ván "chuyên gia" #362 của sudoku.com cần quy tắc 45, không phải đoán, 32 cage.
export const PROFILES: Record<Difficulty, DifficultyProfile> = {
  easy: { sizeWeights: [0, 1, 6, 3], maxSize: 3, technique: 0, maxCages: 81, maxGuesses: 0 },
  medium: { sizeWeights: [0, 0.5, 4, 4, 1.5], maxSize: 4, technique: 1, maxCages: 34, maxGuesses: 0 },
  hard: { sizeWeights: [0, 0.3, 3, 4, 2.5, 0.7], maxSize: 5, technique: 1, maxCages: 29, maxGuesses: 0 },
  expert: { sizeWeights: [0, 0.2, 2.5, 3.5, 3, 1.5], maxSize: 5, technique: 2, maxCages: 30, maxGuesses: 30 },
  // Cage tới 6 ô, ít cage, bộ giải phải đoán nhiều lần. Sinh chậm (vài giây mỗi đề).
  master: {
    sizeWeights: [0, 0, 1, 2.5, 3.5, 2.5, 1.2],
    maxSize: 6,
    technique: 2,
    maxCages: 25,
    minGuesses: 10,
    maxGuesses: 300,
  },
}

export type GeneratedPuzzle = {
  solution: number[]
  cages: Cage[]
  technique: Technique
  /** Số lần bộ giải phải đoán (chỉ khác 0 khi technique = 2). */
  guesses: number
}

const NEIGHBORS: number[][] = Array.from({ length: CELLS }, (_, i) => {
  const r = rowOf(i)
  const c = colOf(i)
  const out: number[] = []
  if (r > 0) out.push(i - 9)
  if (r < 8) out.push(i + 9)
  if (c > 0) out.push(i - 1)
  if (c < 8) out.push(i + 1)
  return out
})

/** Sinh một lưới Sudoku hoàn chỉnh ngẫu nhiên bằng quay lui với thứ tự số xáo trộn. */
export function randomSolvedGrid(rng: Rng): number[] {
  const values = new Array<number>(CELLS).fill(0)
  const rows = new Uint16Array(9)
  const cols = new Uint16Array(9)
  const boxes = new Uint16Array(9)

  const fill = (i: number): boolean => {
    if (i === CELLS) return true
    const r = rowOf(i)
    const c = colOf(i)
    const b = boxOf(i)
    const used = rows[r] | cols[c] | boxes[b]
    for (const d of shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9])) {
      const bit = 1 << d
      if (used & bit) continue
      values[i] = d
      rows[r] |= bit
      cols[c] |= bit
      boxes[b] |= bit
      if (fill(i + 1)) return true
      rows[r] &= ~bit
      cols[c] &= ~bit
      boxes[b] &= ~bit
    }
    values[i] = 0
    return false
  }

  fill(0)
  return values
}

const ownerMap = (cages: number[][]) => {
  const owner = new Int16Array(CELLS).fill(-1)
  cages.forEach((cells, k) => {
    for (const i of cells) owner[i] = k
  })
  return owner
}

const digitMask = (cells: readonly number[], solution: readonly number[]) =>
  cells.reduce((m, i) => m | (1 << solution[i]), 0)

/** Chia lưới thành các cage liền nhau, mỗi cage không lặp số. */
export function partition(rng: Rng, solution: readonly number[], profile: DifficultyProfile): number[][] {
  const owner = new Int16Array(CELLS).fill(-1)
  const cages: number[][] = []

  for (const start of shuffle(rng, Array.from({ length: CELLS }, (_, i) => i))) {
    if (owner[start] >= 0) continue
    const target = weighted(rng, profile.sizeWeights)
    const cage = [start]
    let mask = 1 << solution[start]
    owner[start] = cages.length

    while (cage.length < target) {
      const frontier = new Set<number>()
      for (const i of cage) {
        for (const j of NEIGHBORS[i]) {
          if (owner[j] < 0 && !(mask & (1 << solution[j]))) frontier.add(j)
        }
      }
      if (!frontier.size) break
      const next = pick(rng, [...frontier])
      cage.push(next)
      owner[next] = cages.length
      mask |= 1 << solution[next]
    }
    cages.push(cage)
  }

  // Cage một ô sinh ra do không mở rộng được: thử ghép vào cage bên cạnh.
  const singleWeight = profile.sizeWeights[1] ?? 0
  const singleShare = singleWeight / profile.sizeWeights.reduce((a, b) => a + b, 0)
  for (let k = 0; k < cages.length; k++) {
    const cells = cages[k]
    if (cells.length !== 1 || rng() < singleShare) continue
    const [x] = cells
    const owners = ownerMap(cages)
    const options = NEIGHBORS[x]
      .map((j) => owners[j])
      .filter(
        (j) =>
          j !== k &&
          cages[j].length < profile.maxSize &&
          !(digitMask(cages[j], solution) & (1 << solution[x])),
      )
    if (!options.length) continue
    cages[pick(rng, options)].push(x)
    cells.length = 0
  }

  return cages.filter((c) => c.length > 0)
}

/** Các thành phần liên thông của một tập ô. */
function components(cells: readonly number[]): number[][] {
  const left = new Set(cells)
  const out: number[][] = []
  for (const start of cells) {
    if (!left.has(start)) continue
    left.delete(start)
    const comp = [start]
    for (let q = 0; q < comp.length; q++) {
      for (const j of NEIGHBORS[comp[q]]) {
        if (left.has(j)) {
          left.delete(j)
          comp.push(j)
        }
      }
    }
    out.push(comp)
  }
  return out
}

const toCages = (cages: number[][], solution: readonly number[]): Cage[] =>
  cages.map((cells) => {
    const sorted = [...cells].sort((a, b) => a - b)
    return { cells: sorted, sum: sorted.reduce((s, i) => s + solution[i], 0) }
  })

/** Sửa phân chia cage cho tới khi đề có nghiệm duy nhất. Trả về số lần đoán của lần giải cuối. */
export function makeUnique(
  rng: Rng,
  solution: readonly number[],
  initial: number[][],
  maxSize: number,
): { cages: Cage[]; guesses: number } {
  let cages = initial.map((c) => [...c])

  for (let step = 0; ; step++) {
    const specs = toCages(cages, solution)
    const result = solve({ cages: specs }, 2)
    if (result.count === 0) throw new Error('Phân chia cage không khớp với lưới đáp án')
    if (result.count === 1) return { cages: specs, guesses: result.guesses }

    const [a, b] = result.solutions
    const differing = a.flatMap((v, i) => (v !== b[i] ? [i] : []))
    const x = pick(rng, differing)
    const owner = ownerMap(cages)
    const k = owner[x]

    // Tách x khỏi cage cũ; phần còn lại có thể bị đứt thành nhiều mảnh.
    const rest = cages[k].filter((i) => i !== x)
    cages = [...cages.filter((_, j) => j !== k), ...components(rest)]

    const after = ownerMap(cages)
    const options = [...new Set(NEIGHBORS[x].map((j) => after[j]))].filter(
      (j) =>
        j >= 0 &&
        !cages[j].some((i) => rest.includes(i)) &&
        cages[j].length < maxSize &&
        !(digitMask(cages[j], solution) & (1 << solution[x])),
    )
    // Sau nhiều bước mà vẫn chưa duy nhất thì chỉ tách thành cage một ô (chắc chắn hội tụ).
    if (options.length && step < 60 && rng() < 0.6) cages[pick(rng, options)].push(x)
    else cages.push([x])
  }
}

/** Tạo một đề với độ khó yêu cầu. Nếu hết số lần thử thì trả về đề gần nhất. */
export function generate(rng: Rng, difficulty: Difficulty, maxAttempts = 300): GeneratedPuzzle {
  const profile = PROFILES[difficulty]
  const distance = (p: GeneratedPuzzle) =>
    Math.abs(p.technique - profile.technique) * 1000 +
    Math.max(0, p.cages.length - profile.maxCages) * 10 +
    Math.max(0, p.guesses - profile.maxGuesses) +
    Math.max(0, (profile.minGuesses ?? 0) - p.guesses)
  let best: GeneratedPuzzle | null = null

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const solution = randomSolvedGrid(rng)
    const { cages } = makeUnique(rng, solution, partition(rng, solution, profile), profile.maxSize)
    const { technique, guesses } = gradeTechnique(cages)
    const candidate: GeneratedPuzzle = { solution, cages, technique, guesses }
    const d = distance(candidate)
    if (d === 0) return candidate
    if (!best || d < distance(best)) best = candidate
  }
  return best!
}

import { CELLS, boxOf, colOf, rowOf } from './grid.ts'

/**
 * Bộ giải Killer Sudoku: lan truyền ràng buộc kết hợp quay lui.
 *
 * Ứng viên của mỗi ô lưu dạng bitmask (bit d bật nghĩa là ô có thể là số d).
 * Các bước lan truyền, lặp tới khi không suy thêm được gì:
 *   1. Nhóm tổng: mỗi cage, cùng với các "cage ảo" suy ra từ quy tắc 45, là một
 *      nhóm ô có tổng cố định và không lặp số. Với mỗi nhóm, quy hoạch động trên
 *      tập chữ số đã dùng cho biết chính xác số nào còn đặt được vào từng ô.
 *   2. Naked single: ô chỉ còn một ứng viên.
 *   3. Hidden single: trong một hàng, cột hoặc khối, số d chỉ đặt được vào một ô.
 * Khi hết suy luận thì đoán ở ô có ít ứng viên nhất.
 */

export type CageSpec = { cells: readonly number[]; sum: number }

export type SolveInput = {
  cages: readonly CageSpec[]
  /** 81 số, 0 là ô trống. */
  givens?: ArrayLike<number>
}

export type SolveOptions = {
  /** Dùng cage ảo từ quy tắc 45. Tắt đi để chấm độ khó. Mặc định bật. */
  rule45?: boolean
}

export type SolveResult = {
  /** Số nghiệm tìm được, tối đa bằng `limit`. */
  count: number
  solutions: number[][]
  /** Số lần phải đoán (nút rẽ nhánh). Dùng làm thước đo độ khó. */
  guesses: number
}

const ALL = 0x3fe // bit 1..9

const POP = new Uint8Array(1024)
const SUM = new Uint8Array(1024)
for (let m = 1; m < 1024; m++) {
  POP[m] = POP[m >> 1] + (m & 1)
  SUM[m] = SUM[m & (m - 1)] + (31 - Math.clz32(m & -m))
}

const digitOf = (singleBit: number) => 31 - Math.clz32(singleBit)

/** 27 đơn vị: 9 hàng, 9 cột, 9 khối. */
const UNITS: number[][] = Array.from({ length: 27 }, () => [])
const UNITS_OF: [number, number, number][] = []
for (let i = 0; i < CELLS; i++) {
  const u: [number, number, number] = [rowOf(i), 9 + colOf(i), 18 + boxOf(i)]
  UNITS_OF.push(u)
  for (const k of u) UNITS[k].push(i)
}

/**
 * Quy tắc 45: tổng mỗi hàng, cột, khối là 45. Trừ đi các cage nằm trọn trong
 * đơn vị đó, phần ô còn lại (innie) có tổng biết trước. Tương tự, các cage chạm
 * vào đơn vị có phần thò ra ngoài (outie) với tổng biết trước. Phần nào nằm gọn
 * trong một đơn vị thì các số không lặp, nên dùng được như một cage ảo.
 */
export function virtualCages(cages: readonly CageSpec[]): CageSpec[] {
  const owner = new Int16Array(CELLS).fill(-1)
  cages.forEach((c, k) => {
    for (const i of c.cells) owner[i] = k
  })
  const unitOfAll = (cells: number[]) =>
    cells.length > 0 && [0, 1, 2].some((t) => cells.every((i) => UNITS_OF[i][t] === UNITS_OF[cells[0]][t]))

  const out: CageSpec[] = []
  const seen = new Set<string>()
  const add = (cells: number[], sum: number) => {
    if (cells.length === 0 || cells.length >= 9 || !unitOfAll(cells)) return
    const key = [...cells].sort((a, b) => a - b).join(',')
    if (seen.has(key)) return
    seen.add(key)
    out.push({ cells, sum })
  }
  for (const c of cages) seen.add([...c.cells].sort((a, b) => a - b).join(','))

  for (const unit of UNITS) {
    const inUnit = new Set(unit)
    const touching = [...new Set(unit.map((i) => owner[i]))]
    if (touching.some((k) => k < 0)) continue
    let insideSum = 0
    let touchingSum = 0
    const innies: number[] = []
    const outies: number[] = []
    for (const k of touching) {
      const cells = cages[k].cells
      touchingSum += cages[k].sum
      if (cells.every((i) => inUnit.has(i))) insideSum += cages[k].sum
      else {
        for (const i of cells) (inUnit.has(i) ? innies : outies).push(i)
      }
    }
    add(innies, 45 - insideSum)
    add(outies, touchingSum - 45)
  }
  return out
}

type State = {
  values: Uint8Array
  unitUsed: Uint16Array
  cageUsed: Uint16Array
  /** Ứng viên còn lại của mỗi ô sau các suy luận nhóm tổng. */
  restrict: Uint16Array
}

const cloneState = (s: State): State => ({
  values: s.values.slice(),
  unitUsed: s.unitUsed.slice(),
  cageUsed: s.cageUsed.slice(),
  restrict: s.restrict.slice(),
})

class Solver {
  private readonly cageOf: Int16Array
  private readonly groups: CageSpec[]
  private readonly cageCount: number
  private readonly limit: number
  // Bộ nhớ tạm cho quy hoạch động: 10 tầng × 1024 tập chữ số.
  private readonly reach = new Uint8Array(10 * 1024)
  private readonly good = new Uint8Array(10 * 1024)
  private readonly levels: number[][] = Array.from({ length: 10 }, () => [])
  private readonly empties: number[] = []
  private readonly support = new Uint16Array(9)
  readonly solutions: number[][] = []
  guesses = 0

  constructor(cages: readonly CageSpec[], limit: number, rule45: boolean) {
    this.limit = limit
    this.cageCount = cages.length
    this.cageOf = new Int16Array(CELLS).fill(-1)
    cages.forEach((c, k) => {
      for (const i of c.cells) this.cageOf[i] = k
    })
    this.groups = rule45 ? [...cages, ...virtualCages(cages)] : [...cages]
  }

  initialState(givens?: ArrayLike<number>): State | null {
    const s: State = {
      values: new Uint8Array(CELLS),
      unitUsed: new Uint16Array(27),
      cageUsed: new Uint16Array(this.cageCount),
      restrict: new Uint16Array(CELLS).fill(ALL),
    }
    if (givens) {
      for (let i = 0; i < CELLS; i++) {
        const d = givens[i]
        if (!d) continue
        if (!(this.candidates(s, i) & (1 << d))) return null
        this.assign(s, i, d)
      }
    }
    return s
  }

  private assign(s: State, i: number, d: number) {
    const bit = 1 << d
    s.values[i] = d
    s.restrict[i] = bit
    const [r, c, b] = UNITS_OF[i]
    s.unitUsed[r] |= bit
    s.unitUsed[c] |= bit
    s.unitUsed[b] |= bit
    const k = this.cageOf[i]
    if (k >= 0) s.cageUsed[k] |= bit
  }

  private candidates(s: State, i: number): number {
    const [r, c, b] = UNITS_OF[i]
    let m = s.restrict[i] & ~(s.unitUsed[r] | s.unitUsed[c] | s.unitUsed[b])
    const k = this.cageOf[i]
    if (k >= 0) m &= ~s.cageUsed[k]
    return m
  }

  /**
   * Thu hẹp ứng viên của các ô trống trong một nhóm tổng.
   * Duyệt từng ô theo thứ tự, trạng thái là tập chữ số đã dùng (≤ 512 khả năng):
   * lượt đi đánh dấu các tập đạt được, lượt về giữ các tập dẫn tới đúng tổng,
   * đồng thời ghi lại số nào xuất hiện ở ô nào trong ít nhất một cách điền hợp lệ.
   * Trả về -1 nếu nhóm không còn cách điền, 1 nếu có ô bị thu hẹp, 0 nếu không đổi.
   */
  private narrow(s: State, g: CageSpec): number {
    const E = this.empties
    E.length = 0
    let placed = 0
    for (const i of g.cells) {
      const v = s.values[i]
      if (v) placed |= 1 << v
      else E.push(i)
    }
    const n = E.length
    if (n === 0) return SUM[placed] === g.sum ? 0 : -1
    if (SUM[placed] >= g.sum) return -1

    const { reach, good, levels, support } = this
    for (let t = 0; t <= n; t++) {
      for (const m of levels[t]) {
        reach[t * 1024 + m] = 0
        good[t * 1024 + m] = 0
      }
      levels[t].length = 0
    }

    levels[0].push(placed)
    reach[placed] = 1
    for (let t = 0; t < n; t++) {
      const cand = this.candidates(s, E[t])
      const next = levels[t + 1]
      const base = (t + 1) * 1024
      for (const m of levels[t]) {
        let c = cand & ~m
        while (c) {
          const bit = c & -c
          c &= c - 1
          const nm = m | bit
          if (SUM[nm] > g.sum || reach[base + nm]) continue
          reach[base + nm] = 1
          next.push(nm)
        }
      }
    }

    let ok = false
    for (const m of levels[n]) {
      if (SUM[m] === g.sum) {
        good[n * 1024 + m] = 1
        ok = true
      }
    }
    if (!ok) return -1

    for (let t = n - 1; t >= 0; t--) {
      const cand = this.candidates(s, E[t])
      const base = t * 1024
      const nextBase = (t + 1) * 1024
      let sup = 0
      for (const m of levels[t]) {
        let c = cand & ~m
        while (c) {
          const bit = c & -c
          c &= c - 1
          if (good[nextBase + (m | bit)]) {
            good[base + m] = 1
            sup |= bit
          }
        }
      }
      support[t] = sup
    }

    let changed = 0
    for (let t = 0; t < n; t++) {
      const i = E[t]
      const before = this.candidates(s, i)
      const after = before & support[t]
      if (after !== before) {
        s.restrict[i] &= support[t]
        changed = 1
      }
    }
    return changed
  }

  private propagate(s: State): boolean {
    for (;;) {
      let changed = false

      for (const g of this.groups) {
        const r = this.narrow(s, g)
        if (r < 0) return false
        if (r > 0) changed = true
      }

      for (let i = 0; i < CELLS; i++) {
        if (s.values[i]) continue
        const m = this.candidates(s, i)
        if (!m) return false
        if ((m & (m - 1)) === 0) {
          this.assign(s, i, digitOf(m))
          changed = true
        }
      }

      for (let u = 0; u < 27; u++) {
        for (let d = 1; d <= 9; d++) {
          const bit = 1 << d
          if (s.unitUsed[u] & bit) continue
          let where = -1
          let n = 0
          for (const i of UNITS[u]) {
            if (!s.values[i] && this.candidates(s, i) & bit) {
              n++
              where = i
              if (n > 1) break
            }
          }
          if (n === 0) return false
          if (n === 1) {
            this.assign(s, where, d)
            changed = true
          }
        }
      }

      if (!changed) return true
    }
  }

  search(s: State) {
    if (this.solutions.length >= this.limit) return
    if (!this.propagate(s)) return

    let best = -1
    let bestMask = 0
    let bestCount = 10
    for (let i = 0; i < CELLS; i++) {
      if (s.values[i]) continue
      const m = this.candidates(s, i)
      const n = POP[m]
      if (n < bestCount) {
        best = i
        bestMask = m
        bestCount = n
        if (n === 2) break
      }
    }

    if (best < 0) {
      this.solutions.push(Array.from(s.values))
      return
    }

    this.guesses++
    let m = bestMask
    while (m && this.solutions.length < this.limit) {
      const bit = m & -m
      m &= m - 1
      const child = cloneState(s)
      this.assign(child, best, digitOf(bit))
      this.search(child)
    }
  }
}

/**
 * Mức kỹ thuật cần để giải mà không phải đoán:
 *   0: chỉ suy luận trong từng cage và single,
 *   1: cần thêm quy tắc 45,
 *   2: phải đoán (thử sai).
 */
export type Technique = 0 | 1 | 2

export function gradeTechnique(cages: readonly CageSpec[]): { technique: Technique; guesses: number } {
  if (solve({ cages }, 1, { rule45: false }).guesses === 0) return { technique: 0, guesses: 0 }
  const full = solve({ cages }, 1)
  return { technique: full.guesses === 0 ? 1 : 2, guesses: full.guesses }
}

/** Tìm tối đa `limit` nghiệm. Dùng limit = 2 để kiểm tra đề có nghiệm duy nhất. */
export function solve(input: SolveInput, limit = 2, options: SolveOptions = {}): SolveResult {
  const solver = new Solver(input.cages, limit, options.rule45 ?? true)
  const start = solver.initialState(input.givens)
  if (start) solver.search(start)
  return { count: solver.solutions.length, solutions: solver.solutions, guesses: solver.guesses }
}

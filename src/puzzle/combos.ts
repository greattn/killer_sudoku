/**
 * Các tổ hợp chữ số cho một cage: `size` chữ số khác nhau từ 1–9, tổng bằng `sum`.
 * `include`: các số bắt buộc phải có, `exclude`: các số không được dùng.
 * Kết quả mỗi tổ hợp là mảng tăng dần, danh sách sắp theo thứ tự từ điển.
 */
export function cageCombinations(
  size: number,
  sum: number,
  include: readonly number[] = [],
  exclude: readonly number[] = [],
): number[][] {
  if (!Number.isInteger(size) || !Number.isInteger(sum) || size < 1 || size > 9) return []
  const must = include.reduce((m, d) => m | (1 << d), 0)
  const banned = exclude.reduce((m, d) => m | (1 << d), 0)
  if (must & banned) return []

  const out: number[][] = []
  const pick: number[] = []
  const walk = (from: number, left: number, need: number) => {
    if (need === 0) {
      if (left === 0) out.push([...pick])
      return
    }
    for (let d = from; d <= 9; d++) {
      // Các số tăng dần nên nếu d đã vượt phần tổng còn lại thì dừng.
      if (d > left) break
      if (banned & (1 << d)) continue
      pick.push(d)
      walk(d + 1, left - d, need - 1)
      pick.pop()
    }
  }
  walk(1, sum, size)

  return must ? out.filter((c) => include.every((d) => c.includes(d))) : out
}

/** Số có mặt trong mọi tổ hợp, và số không có mặt trong tổ hợp nào. */
export function summarizeCombinations(combos: readonly number[][]): { always: number[]; never: number[] } {
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9]
  if (!combos.length) return { always: [], never: digits }
  return {
    always: digits.filter((d) => combos.every((c) => c.includes(d))),
    never: digits.filter((d) => combos.every((c) => !c.includes(d))),
  }
}

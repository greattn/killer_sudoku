import { colOf, rowOf } from '../puzzle/grid'

/**
 * Tạo path SVG cho viền nét đứt của một cage, thụt vào trong ô một khoảng `inset`.
 *
 * Mỗi ô vẽ cạnh nào giáp với ô ngoài cage. Đầu mút của cạnh được kéo dài hoặc
 * thu ngắn tuỳ ô bên cạnh và ô chéo, để các đoạn của những ô kề nhau nối liền,
 * kể cả ở góc lõm của cage hình chữ L.
 */
export function cageOutlinePath(cells: number[], size: number, inset: number): string {
  const set = new Set(cells)
  const parts: string[] = []

  for (const i of cells) {
    const r = rowOf(i)
    const c = colOf(i)
    const has = (dr: number, dc: number) => {
      const rr = r + dr
      const cc = c + dc
      return rr >= 0 && rr < 9 && cc >= 0 && cc < 9 && set.has(rr * 9 + cc)
    }
    const x0 = c * size
    const y0 = r * size
    const x1 = x0 + size
    const y1 = y0 + size
    const d = inset

    // Đầu mút của một cạnh: thụt vào nếu ô bên cạnh không thuộc cage,
    // chạm mép ô nếu có, vượt qua mép nếu cả ô chéo cũng thuộc cage (góc lõm).
    const start = (side: boolean, diag: boolean, edge: number) =>
      side ? (diag ? edge - d : edge) : edge + d
    const end = (side: boolean, diag: boolean, edge: number) =>
      side ? (diag ? edge + d : edge) : edge - d

    if (!has(-1, 0)) {
      const y = y0 + d
      parts.push(`M${start(has(0, -1), has(-1, -1), x0)} ${y}H${end(has(0, 1), has(-1, 1), x1)}`)
    }
    if (!has(1, 0)) {
      const y = y1 - d
      parts.push(`M${start(has(0, -1), has(1, -1), x0)} ${y}H${end(has(0, 1), has(1, 1), x1)}`)
    }
    if (!has(0, -1)) {
      const x = x0 + d
      parts.push(`M${x} ${start(has(-1, 0), has(-1, -1), y0)}V${end(has(1, 0), has(1, -1), y1)}`)
    }
    if (!has(0, 1)) {
      const x = x1 - d
      parts.push(`M${x} ${start(has(-1, 0), has(-1, 1), y0)}V${end(has(1, 0), has(1, 1), y1)}`)
    }
  }

  return parts.join('')
}

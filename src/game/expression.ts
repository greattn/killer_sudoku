/**
 * Tính một biểu thức số học đơn giản: + - * / ( ) và dấu trừ đứng trước số.
 * Không dùng eval. Chấp nhận × ÷ và dấu phẩy thập phân.
 * Trả về null nếu biểu thức rỗng, sai cú pháp hoặc chia cho 0.
 */
export function evaluate(input: string): number | null {
  const normalized = input.replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.')
  // "1 2" là hai số thiếu phép tính, không được gộp thành 12 khi bỏ khoảng trắng.
  if (/[\d.]\s+[\d.]/.test(normalized)) return null
  const src = normalized.replace(/\s+/g, '')
  if (!src) return null
  let pos = 0

  const peek = () => src[pos]

  const number = (): number | null => {
    const m = /^\d+(?:\.\d+)?|^\.\d+/.exec(src.slice(pos))
    if (!m) return null
    pos += m[0].length
    return Number(m[0])
  }

  const factor = (): number | null => {
    if (peek() === '-') {
      pos++
      const v = factor()
      return v === null ? null : -v
    }
    if (peek() === '+') {
      pos++
      return factor()
    }
    if (peek() === '(') {
      pos++
      const v = expr()
      if (v === null || peek() !== ')') return null
      pos++
      return v
    }
    return number()
  }

  const term = (): number | null => {
    let v = factor()
    while (v !== null && (peek() === '*' || peek() === '/')) {
      const op = src[pos++]
      const r = factor()
      if (r === null) return null
      if (op === '/' && r === 0) return null
      v = op === '*' ? v * r : v / r
    }
    return v
  }

  function expr(): number | null {
    let v = term()
    while (v !== null && (peek() === '+' || peek() === '-')) {
      const op = src[pos++]
      const r = term()
      if (r === null) return null
      v = op === '+' ? v + r : v - r
    }
    return v
  }

  const result = expr()
  if (result === null || pos !== src.length || !Number.isFinite(result)) return null
  // Bỏ sai số dấu phẩy động kiểu 0.1 + 0.2.
  return Math.round(result * 1e9) / 1e9
}

export const CELLS = 81

export const rowOf = (i: number) => Math.floor(i / 9)
export const colOf = (i: number) => i % 9
export const boxOf = (i: number) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3)
export const indexOf = (r: number, c: number) => r * 9 + c

/** Với mỗi ô: các ô cùng hàng, cột hoặc khối 3×3 (không gồm chính nó). */
export const PEERS: readonly number[][] = Array.from({ length: CELLS }, (_, i) => {
  const peers: number[] = []
  for (let j = 0; j < CELLS; j++) {
    if (j === i) continue
    if (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i)) peers.push(j)
  }
  return peers
})

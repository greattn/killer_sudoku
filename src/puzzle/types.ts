export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert' | 'master'

export type Cage = {
  /** Chỉ số ô (0–80, đánh theo hàng), đã sắp xếp tăng dần. */
  cells: number[]
  /** Tổng các chữ số trong cage. */
  sum: number
}

export type Puzzle = {
  id: string
  name: string
  difficulty: Difficulty
  /** 81 số, 0 là ô trống. Killer Sudoku thường để trống toàn bộ. */
  givens: number[]
  cages: Cage[]
  /** 81 chữ số đáp án. */
  solution: number[]
}

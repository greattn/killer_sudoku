import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { cageMates } from '../puzzle/cages'
import { CELLS, PEERS, colOf, indexOf, rowOf } from '../puzzle/grid'
import type { Puzzle } from '../puzzle/types'

const HISTORY_LIMIT = 300

/** Sai tới số lần này thì thua ván. */
export const MAX_MISTAKES = 10

type Snapshot = {
  values: number[]
  /** Ghi chú mỗi ô dạng bitmask: bit d bật nghĩa là có ghi chú số d. */
  notes: number[]
}

type GameData = Snapshot & {
  puzzle: Puzzle | null
  selected: number | null
  noteMode: boolean
  history: Snapshot[]
  future: Snapshot[]
  mistakes: number
  /** Thời gian chơi, tính bằng giây. */
  elapsed: number
  solved: boolean
  /** Tạm dừng: đồng hồ dừng, không sửa được bàn cờ, bàn cờ bị làm mờ. */
  paused: boolean
  /** Id các đề đã giải xong. */
  completed: string[]
}

type GameActions = {
  /** Nạp đề. Nếu đang chơi dở đúng đề này thì giữ nguyên tiến độ. */
  load: (puzzle: Puzzle) => void
  restart: () => void
  select: (i: number | null) => void
  move: (dr: number, dc: number) => void
  toggleNoteMode: () => void
  /** Tạm dừng hoặc chơi tiếp. Không có tác dụng khi ván đã kết thúc. */
  togglePause: () => void
  /** Điền số d vào ô đang chọn. `asNote` ghi đè chế độ ghi chú hiện tại. */
  input: (d: number, asNote?: boolean) => void
  erase: () => void
  undo: () => void
  redo: () => void
  tick: () => void
}

export type GameState = GameData & GameActions

const blank = () => new Array<number>(CELLS).fill(0)

const freshGame = (puzzle: Puzzle): Partial<GameData> => ({
  puzzle,
  values: puzzle.givens.slice(),
  notes: blank(),
  selected: null,
  history: [],
  future: [],
  mistakes: 0,
  elapsed: 0,
  solved: false,
  paused: false,
})

/** Thua khi sai đủ MAX_MISTAKES lần (suy ra từ số lỗi, không lưu riêng). */
export const isLost = (s: Pick<GameData, 'mistakes' | 'solved'>) => !s.solved && s.mistakes >= MAX_MISTAKES

/** Ván đã kết thúc (thắng hoặc thua): không cho sửa bàn cờ, dừng đồng hồ. */
export const isOver = (s: Pick<GameData, 'mistakes' | 'solved'>) => s.solved || isLost(s)

export const isWrong = (puzzle: Puzzle, values: number[], i: number) =>
  values[i] !== 0 && values[i] !== puzzle.solution[i]

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      /** Lưu trạng thái hiện tại vào lịch sử rồi áp dụng thay đổi. */
      const commit = (next: Partial<GameData>) => {
        const { values, notes, history } = get()
        set({
          ...next,
          history: [...history, { values, notes }].slice(-HISTORY_LIMIT),
          future: [],
        })
      }

      /** Trả về ô đang chọn nếu được phép sửa, ngược lại null. */
      const editable = () => {
        const state = get()
        const { puzzle, selected } = state
        if (!puzzle || selected === null || state.paused || isOver(state) || puzzle.givens[selected]) return null
        return { puzzle, i: selected }
      }

      return {
        puzzle: null,
        values: blank(),
        notes: blank(),
        selected: null,
        noteMode: false,
        history: [],
        future: [],
        mistakes: 0,
        elapsed: 0,
        solved: false,
        paused: false,
        completed: [],

        load: (puzzle) => {
          if (get().puzzle?.id === puzzle.id) set({ puzzle })
          else set(freshGame(puzzle))
        },

        restart: () => {
          const { puzzle } = get()
          if (puzzle) set(freshGame(puzzle))
        },

        select: (i) => set({ selected: i }),

        move: (dr, dc) => {
          const from = get().selected ?? 40
          const r = (rowOf(from) + dr + 9) % 9
          const c = (colOf(from) + dc + 9) % 9
          set({ selected: indexOf(r, c) })
        },

        toggleNoteMode: () => set((s) => ({ noteMode: !s.noteMode })),

        togglePause: () => {
          const state = get()
          if (!state.puzzle) return
          if (state.paused) set({ paused: false })
          else if (!isOver(state)) set({ paused: true })
        },

        input: (d, asNote) => {
          const target = editable()
          if (!target) return
          const { puzzle, i } = target
          const { values, notes, noteMode, mistakes } = get()

          if (asNote ?? noteMode) {
            if (values[i]) return
            const nextNotes = notes.slice()
            nextNotes[i] ^= 1 << d
            commit({ notes: nextNotes })
            return
          }

          if (values[i] === d) return
          const nextValues = values.slice()
          nextValues[i] = d
          const nextNotes = notes.slice()
          nextNotes[i] = 0
          // Xoá ghi chú số d ở các ô cùng hàng, cột, khối và cage.
          const mask = ~(1 << d)
          for (const j of PEERS[i]) nextNotes[j] &= mask
          for (const j of cageMates(puzzle, i)) nextNotes[j] &= mask

          const solved = nextValues.every((v, k) => v === puzzle.solution[k])
          const { completed } = get()
          commit({
            values: nextValues,
            notes: nextNotes,
            mistakes: mistakes + (d !== puzzle.solution[i] ? 1 : 0),
            solved,
            completed: solved && !completed.includes(puzzle.id) ? [...completed, puzzle.id] : completed,
          })
        },

        erase: () => {
          const target = editable()
          if (!target) return
          const { i } = target
          const { values, notes } = get()
          if (!values[i] && !notes[i]) return
          const nextValues = values.slice()
          const nextNotes = notes.slice()
          nextValues[i] = 0
          nextNotes[i] = 0
          commit({ values: nextValues, notes: nextNotes })
        },

        undo: () => {
          const state = get()
          const { history, future, values, notes } = state
          const prev = history.at(-1)
          if (!prev || state.paused || isOver(state)) return
          set({ ...prev, history: history.slice(0, -1), future: [...future, { values, notes }] })
        },

        redo: () => {
          const state = get()
          const { history, future, values, notes } = state
          const next = future.at(-1)
          if (!next || state.paused || isOver(state)) return
          set({ ...next, future: future.slice(0, -1), history: [...history, { values, notes }] })
        },

        tick: () => {
          const state = get()
          if (state.puzzle && !state.paused && !isOver(state)) set({ elapsed: state.elapsed + 1 })
        },
      }
    },
    {
      name: 'killer-sudoku:v1',
      partialize: (s) => ({
        puzzle: s.puzzle,
        values: s.values,
        notes: s.notes,
        noteMode: s.noteMode,
        history: s.history.slice(-50),
        mistakes: s.mistakes,
        elapsed: s.elapsed,
        solved: s.solved,
        paused: s.paused,
        completed: s.completed,
      }),
    },
  ),
)

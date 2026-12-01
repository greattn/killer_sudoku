import { useMemo } from 'react'
import { isWrong, useGame } from '../game/store'
import { CELLS, boxOf, colOf, rowOf } from '../puzzle/grid'
import { cageOutlinePath } from './cageOutline'

const S = 60 // kích thước một ô trong toạ độ SVG
const SIZE = S * 9
const INSET = 5 // khoảng thụt của viền cage so với mép ô
const LINES = [1, 2, 3, 4, 5, 6, 7, 8]
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const ALL_CELLS = Array.from({ length: CELLS }, (_, i) => i)

export function Board() {
  const puzzle = useGame((s) => s.puzzle)
  const values = useGame((s) => s.values)
  const notes = useGame((s) => s.notes)
  const selected = useGame((s) => s.selected)
  const select = useGame((s) => s.select)

  const cages = useMemo(
    () =>
      puzzle?.cages.map((cage) => ({
        sum: cage.sum,
        anchor: cage.cells[0],
        path: cageOutlinePath(cage.cells, S, INSET),
      })) ?? [],
    [puzzle],
  )

  if (!puzzle) return null

  const selectedValue = selected === null ? 0 : values[selected]

  const cellClass = (i: number) => {
    if (i === selected) return 'cell cell--selected'
    if (selectedValue && values[i] === selectedValue) return 'cell cell--same'
    if (
      selected !== null &&
      (rowOf(i) === rowOf(selected) || colOf(i) === colOf(selected) || boxOf(i) === boxOf(selected))
    ) {
      return 'cell cell--peer'
    }
    return 'cell'
  }

  return (
    <svg
      className="board"
      viewBox={`-2 -2 ${SIZE + 4} ${SIZE + 4}`}
      role="grid"
      aria-label="Bàn cờ Killer Sudoku"
    >
      {/* Nền ô, cũng là vùng nhận click */}
      <g>
        {ALL_CELLS.map((i) => (
          <rect
            key={i}
            className={cellClass(i)}
            x={colOf(i) * S}
            y={rowOf(i) * S}
            width={S}
            height={S}
            onPointerDown={() => select(i)}
          />
        ))}
      </g>

      <g className="overlay">
        {LINES.filter((k) => k % 3 !== 0).map((k) => (
          <g key={k} className="grid-line">
            <line x1={k * S} y1={0} x2={k * S} y2={SIZE} />
            <line x1={0} y1={k * S} x2={SIZE} y2={k * S} />
          </g>
        ))}

        {cages.map((cage) => (
          <path key={cage.anchor} className="cage" d={cage.path} />
        ))}

        {LINES.filter((k) => k % 3 === 0).map((k) => (
          <g key={k} className="grid-line grid-line--box">
            <line x1={k * S} y1={0} x2={k * S} y2={SIZE} />
            <line x1={0} y1={k * S} x2={SIZE} y2={k * S} />
          </g>
        ))}
        <rect className="board-border" x={0} y={0} width={SIZE} height={SIZE} />

        {/* Tổng của cage ở ô đầu tiên, có nền để che nét đứt */}
        {cages.map((cage) => {
          const x = colOf(cage.anchor) * S + INSET - 1
          const y = rowOf(cage.anchor) * S + INSET - 1
          const width = String(cage.sum).length * 7.5 + 4
          return (
            <g key={cage.anchor}>
              <rect className={cellClass(cage.anchor)} x={x} y={y} width={width} height={14} />
              <text className="cage-sum" x={x + 2} y={y + 11}>
                {cage.sum}
              </text>
            </g>
          )
        })}

        {ALL_CELLS.map((i) => {
          const x0 = colOf(i) * S
          const y0 = rowOf(i) * S
          if (values[i]) {
            const kind = puzzle.givens[i] ? 'given' : isWrong(puzzle, values, i) ? 'wrong' : 'user'
            return (
              <text key={i} className={`digit digit--${kind}`} x={x0 + S / 2} y={y0 + S / 2 + 3}>
                {values[i]}
              </text>
            )
          }
          if (!notes[i]) return null
          return (
            <g key={i} className="notes">
              {DIGITS.filter((d) => notes[i] & (1 << d)).map((d) => (
                <text
                  key={d}
                  className={d === selectedValue ? 'note note--match' : 'note'}
                  x={x0 + 14 + ((d - 1) % 3) * 16}
                  y={y0 + 26 + Math.floor((d - 1) / 3) * 13}
                >
                  {d}
                </text>
              ))}
            </g>
          )
        })}
      </g>
    </svg>
  )
}

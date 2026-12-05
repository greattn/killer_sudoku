import { useMemo, useState } from 'react'
import { evaluate } from '../game/expression'
import { useGame } from '../game/store'
import { cageIndexOf } from '../puzzle/cages'
import { cageCombinations, summarizeCombinations } from '../puzzle/combos'

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
type Mark = 'in' | 'out'

/** Bấm một số: không đánh dấu → bắt buộc có → loại trừ → không đánh dấu. */
const nextMark = (m: Mark | undefined): Mark | undefined => (m === undefined ? 'in' : m === 'in' ? 'out' : undefined)

export function Calculator() {
  const puzzle = useGame((s) => s.puzzle)
  const selected = useGame((s) => s.selected)
  const values = useGame((s) => s.values)

  const [expression, setExpression] = useState('')
  const [sum, setSum] = useState('')
  const [size, setSize] = useState('')
  const [marks, setMarks] = useState<Partial<Record<number, Mark>>>({})

  const result = evaluate(expression)

  const ready = sum !== '' && size !== ''
  const combos = useMemo(() => {
    if (!ready) return []
    const include = DIGITS.filter((d) => marks[d] === 'in')
    const exclude = DIGITS.filter((d) => marks[d] === 'out')
    return cageCombinations(Number(size), Number(sum), include, exclude)
  }, [ready, sum, size, marks])
  const summary = summarizeCombinations(combos)

  const cage = puzzle && selected !== null ? puzzle.cages[cageIndexOf(puzzle)[selected]] : undefined

  /** Lấy tổng và số ô của cage chứa ô đang chọn; các số đã điền trong cage thành "bắt buộc có". */
  const fillFromCage = () => {
    if (!cage) return
    setSum(String(cage.sum))
    setSize(String(cage.cells.length))
    const next: Partial<Record<number, Mark>> = {}
    for (const i of cage.cells) if (values[i]) next[values[i]] = 'in'
    setMarks(next)
  }

  return (
    <details className="calc">
      <summary className="calc__toggle">Máy tính</summary>

      <section className="calc__section">
        <label className="calc__label" htmlFor="calc-expr">
          Phép tính nhanh
        </label>
        <div className="calc__expr">
          <input
            id="calc-expr"
            className="calc__input"
            placeholder="vd: 45 - 12 - 7"
            inputMode="text"
            autoComplete="off"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
          />
          <span className={result === null && expression ? 'calc__result calc__result--bad' : 'calc__result'}>
            {expression ? (result === null ? '?' : `= ${result}`) : ''}
          </span>
        </div>
        <div className="calc__chips">
          {['45 - ', '90 - ', '135 - '].map((p) => (
            <button
              key={p}
              type="button"
              className="chip"
              // "12 + 7" → "45 - (12 + 7)": trừ cả tổng đã nhập, không chỉ số đầu tiên.
              onClick={() => setExpression(/[+\-*/×÷]/.test(expression.trim()) ? `${p}(${expression.trim()})` : p + expression)}
            >
              {p.trim()}
            </button>
          ))}
          <button type="button" className="chip" onClick={() => setExpression('')} disabled={!expression}>
            Xoá
          </button>
        </div>
      </section>

      <section className="calc__section">
        <span className="calc__label">Tổ hợp cage</span>
        <div className="calc__row">
          <label className="calc__field">
            Tổng
            <input
              className="calc__input calc__input--small"
              type="number"
              inputMode="numeric"
              min={1}
              max={45}
              value={sum}
              onChange={(e) => setSum(e.target.value)}
            />
          </label>
          <label className="calc__field">
            Số ô
            <input
              className="calc__input calc__input--small"
              type="number"
              inputMode="numeric"
              min={1}
              max={9}
              value={size}
              onChange={(e) => setSize(e.target.value)}
            />
          </label>
          <button type="button" className="chip chip--wide" onClick={fillFromCage} disabled={!cage}>
            Lấy cage đang chọn
          </button>
        </div>

        <div className="calc__digits" role="group" aria-label="Bắt buộc có hoặc loại trừ">
          {DIGITS.map((d) => (
            <button
              key={d}
              type="button"
              className={marks[d] ? `digit-chip digit-chip--${marks[d]}` : 'digit-chip'}
              onClick={() => setMarks((m) => ({ ...m, [d]: nextMark(m[d]) }))}
              title={marks[d] === 'in' ? 'Bắt buộc có' : marks[d] === 'out' ? 'Loại trừ' : 'Không đánh dấu'}
              aria-label={`${d}: ${marks[d] === 'in' ? 'bắt buộc có' : marks[d] === 'out' ? 'loại trừ' : 'không đánh dấu'}`}
            >
              {d}
            </button>
          ))}
        </div>
        <p className="calc__note">Bấm số: lần 1 bắt buộc có, lần 2 loại trừ, lần 3 bỏ đánh dấu.</p>

        {ready && (
          <div className="calc__out">
            {combos.length === 0 ? (
              <p className="calc__empty">Không có tổ hợp nào.</p>
            ) : (
              <>
                <ul className="calc__combos">
                  {combos.map((c) => (
                    <li key={c.join('')}>{c.join(' ')}</li>
                  ))}
                </ul>
                <p className="calc__summary">
                  {combos.length} tổ hợp
                  {summary.always.length > 0 && <> · luôn có {summary.always.join(', ')}</>}
                  {summary.never.length > 0 && summary.never.length < 9 && <> · không có {summary.never.join(', ')}</>}
                </p>
              </>
            )}
          </div>
        )}
      </section>
    </details>
  )
}

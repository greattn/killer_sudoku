import { useMemo } from 'react'
import { useGame } from '../game/store'

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9]

export function NumberPad() {
  const values = useGame((s) => s.values)
  const noteMode = useGame((s) => s.noteMode)
  const input = useGame((s) => s.input)
  const paused = useGame((s) => s.paused)

  const counts = useMemo(() => {
    const c = new Array<number>(10).fill(0)
    for (const v of values) c[v]++
    return c
  }, [values])

  return (
    <div className={noteMode ? 'numpad numpad--notes' : 'numpad'}>
      {DIGITS.map((d) => {
        const left = Math.max(0, 9 - counts[d])
        return (
          <button
            key={d}
            type="button"
            className="numpad__key"
            disabled={paused || (left === 0 && !noteMode)}
            // Shift + click đảo chế độ cho lần bấm này, giống Shift + phím số.
            onClick={(e) => input(d, e.shiftKey ? !noteMode : undefined)}
            aria-label={noteMode ? `Ghi chú số ${d}` : `Điền số ${d}`}
          >
            <span className="numpad__digit">{d}</span>
            <span className="numpad__left">{left || ''}</span>
          </button>
        )
      })}
    </div>
  )
}

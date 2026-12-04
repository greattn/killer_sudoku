import { DIFFICULTY_LABEL, formatTime } from '../game/format'
import { MAX_MISTAKES, useGame } from '../game/store'

export function StatusBar() {
  const puzzle = useGame((s) => s.puzzle)
  const mistakes = useGame((s) => s.mistakes)
  const elapsed = useGame((s) => s.elapsed)

  if (!puzzle) return null

  return (
    <div className="status">
      <div className="status__item">
        <span className="status__label">Độ khó</span>
        <span className="status__value">{DIFFICULTY_LABEL[puzzle.difficulty]}</span>
      </div>
      <div className="status__item">
        <span className="status__label">Lỗi</span>
        <span className={mistakes >= MAX_MISTAKES - 2 ? 'status__value status__value--danger' : 'status__value'}>
          {mistakes}/{MAX_MISTAKES}
        </span>
      </div>
      <div className="status__item">
        <span className="status__label">Thời gian</span>
        <span className="status__value status__value--time">{formatTime(elapsed)}</span>
      </div>
    </div>
  )
}

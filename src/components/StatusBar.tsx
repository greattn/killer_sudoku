import { DIFFICULTY_LABEL, formatTime } from '../game/format'
import { MAX_MISTAKES, isOver, useGame } from '../game/store'

export function StatusBar() {
  const puzzle = useGame((s) => s.puzzle)
  const mistakes = useGame((s) => s.mistakes)
  const elapsed = useGame((s) => s.elapsed)
  const paused = useGame((s) => s.paused)
  const over = useGame(isOver)
  const togglePause = useGame((s) => s.togglePause)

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
        <span className="status__time">
          <span className="status__value status__value--time">{formatTime(elapsed)}</span>
          <button
            type="button"
            className="pause-btn"
            onClick={togglePause}
            disabled={over && !paused}
            aria-label={paused ? 'Chơi tiếp (P)' : 'Tạm dừng (P)'}
            title={paused ? 'Chơi tiếp (P)' : 'Tạm dừng (P)'}
          >
            {paused ? (
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M5 3.5v9l7-4.5z" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <rect x="4" y="3.5" width="2.6" height="9" rx="0.6" />
                <rect x="9.4" y="3.5" width="2.6" height="9" rx="0.6" />
              </svg>
            )}
          </button>
        </span>
      </div>
    </div>
  )
}

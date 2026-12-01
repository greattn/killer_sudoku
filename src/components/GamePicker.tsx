import { DIFFICULTIES, DIFFICULTY_LABEL } from '../game/format'
import { useGame } from '../game/store'
import { useNewGame } from '../game/useNewGame'

export function GamePicker() {
  const current = useGame((s) => s.puzzle?.difficulty)
  const { start, loading } = useNewGame()

  return (
    <div className="picker">
      <div className="picker__levels" role="group" aria-label="Độ khó">
        {DIFFICULTIES.map((d) => (
          <button
            key={d}
            type="button"
            className={d === current ? 'picker__level picker__level--on' : 'picker__level'}
            aria-pressed={d === current}
            disabled={loading}
            onClick={() => start(d)}
          >
            {DIFFICULTY_LABEL[d]}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="control control--on picker__new"
        disabled={loading || !current}
        onClick={() => current && start(current)}
      >
        Ván mới
      </button>
    </div>
  )
}

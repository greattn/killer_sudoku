import { useEffect } from 'react'
import { Board } from './components/Board'
import { Calculator } from './components/Calculator'
import { Controls } from './components/Controls'
import { GamePicker } from './components/GamePicker'
import { NumberPad } from './components/NumberPad'
import { StatusBar } from './components/StatusBar'
import { formatTime } from './game/format'
import { useKeyboard, useTimer } from './game/hooks'
import { randomPuzzle } from './game/library'
import { MAX_MISTAKES, isLost, useGame } from './game/store'
import { useNewGame } from './game/useNewGame'

export default function App() {
  const puzzle = useGame((s) => s.puzzle)
  const solved = useGame((s) => s.solved)
  const lost = useGame(isLost)
  const restart = useGame((s) => s.restart)
  const mistakes = useGame((s) => s.mistakes)
  const elapsed = useGame((s) => s.elapsed)
  const paused = useGame((s) => s.paused)
  const togglePause = useGame((s) => s.togglePause)
  const { start } = useNewGame()

  // Lần đầu mở app (chưa có ván nào được lưu): nạp một đề trung bình.
  useEffect(() => {
    if (useGame.getState().puzzle) return
    let cancelled = false
    randomPuzzle('medium', new Set()).then((p) => {
      if (!cancelled && !useGame.getState().puzzle) useGame.getState().load(p)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useKeyboard()
  useTimer()

  return (
    <main className="app">
      <header className="app__header">
        <h1>Killer Sudoku</h1>
        {puzzle && <span className="app__puzzle-name">{puzzle.name}</span>}
      </header>

      <div className="game">
        <section className="game__board">
          <StatusBar />
          <div className={paused ? 'board-wrap board-wrap--paused' : 'board-wrap'}>
            <Board />
            {paused && (
              <div className="win win--paused" role="status">
                <p className="win__title">Tạm dừng</p>
                <p className="win__stats">{formatTime(elapsed)}</p>
                <button type="button" className="control control--on" onClick={togglePause}>
                  Chơi tiếp
                </button>
              </div>
            )}
            {solved && puzzle && (
              <div className="win" role="status">
                <p className="win__title">Hoàn thành!</p>
                <p className="win__stats">
                  {formatTime(elapsed)} · {mistakes} lỗi
                </p>
                <button
                  type="button"
                  className="control control--on"
                  onClick={() => start(puzzle.difficulty, { confirm: false })}
                >
                  Ván tiếp theo
                </button>
              </div>
            )}
            {lost && puzzle && (
              <div className="win win--lost" role="status">
                <p className="win__title">Thua rồi</p>
                <p className="win__stats">Đã sai {MAX_MISTAKES} lần</p>
                <div className="win__actions">
                  <button type="button" className="control" onClick={restart}>
                    Chơi lại ván này
                  </button>
                  <button
                    type="button"
                    className="control control--on"
                    onClick={() => start(puzzle.difficulty, { confirm: false })}
                  >
                    Ván mới
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="game__panel">
          <GamePicker />
          <Controls />
          <NumberPad />
          <Calculator />
          <p className="hint">
            Phím <kbd>1</kbd>–<kbd>9</kbd> để điền, <kbd>Shift</kbd> + số hoặc <kbd>Shift</kbd> + click để ghi chú, mũi tên để di chuyển, <kbd>P</kbd> để tạm dừng.
          </p>
        </aside>
      </div>
    </main>
  )
}

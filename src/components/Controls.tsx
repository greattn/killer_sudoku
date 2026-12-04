import { isOver, useGame } from '../game/store'

export function Controls() {
  const canUndo = useGame((s) => s.history.length > 0 && !isOver(s))
  const noteMode = useGame((s) => s.noteMode)
  const undo = useGame((s) => s.undo)
  const erase = useGame((s) => s.erase)
  const toggleNoteMode = useGame((s) => s.toggleNoteMode)
  const restart = useGame((s) => s.restart)

  return (
    <div className="controls">
      <button type="button" className="control" onClick={undo} disabled={!canUndo}>
        <span className="control__label">Hoàn tác</span>
        <kbd>Ctrl+Z</kbd>
      </button>
      <button type="button" className="control" onClick={erase}>
        <span className="control__label">Xoá</span>
        <kbd>Del</kbd>
      </button>
      <button
        type="button"
        className={noteMode ? 'control control--on' : 'control'}
        onClick={toggleNoteMode}
        aria-pressed={noteMode}
      >
        <span className="control__label">Ghi chú {noteMode ? 'bật' : 'tắt'}</span>
        <kbd>N</kbd>
      </button>
      <button
        type="button"
        className="control"
        onClick={() => {
          if (window.confirm('Chơi lại từ đầu? Tiến độ hiện tại sẽ mất.')) restart()
        }}
      >
        <span className="control__label">Chơi lại</span>
      </button>
    </div>
  )
}

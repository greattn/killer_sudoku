import { useEffect } from 'react'
import { useGame } from './store'

/** Phím tắt: 1–9 điền số, Shift+số ghi chú, mũi tên di chuyển, Backspace xoá, N bật/tắt ghi chú, P tạm dừng, Ctrl+Z/Y hoàn tác/làm lại. */
export function useKeyboard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Đang gõ vào ô nhập (ví dụ ô số ván) thì để phím cho ô đó.
      const t = e.target
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return

      const game = useGame.getState()
      const mod = e.ctrlKey || e.metaKey

      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)
      if (digit && !mod && !e.altKey) {
        e.preventDefault()
        game.input(Number(digit[1]), e.shiftKey ? !game.noteMode : undefined)
        return
      }

      if (mod) {
        const key = e.key.toLowerCase()
        if (key === 'z' && !e.shiftKey) game.undo()
        else if (key === 'y' || (key === 'z' && e.shiftKey)) game.redo()
        else return
        e.preventDefault()
        return
      }

      switch (e.key) {
        case 'ArrowUp':
          game.move(-1, 0)
          break
        case 'ArrowDown':
          game.move(1, 0)
          break
        case 'ArrowLeft':
          game.move(0, -1)
          break
        case 'ArrowRight':
          game.move(0, 1)
          break
        case 'Backspace':
        case 'Delete':
        case '0':
          game.erase()
          break
        case 'n':
        case 'N':
          game.toggleNoteMode()
          break
        case 'p':
        case 'P':
          game.togglePause()
          break
        case 'Escape':
          game.select(null)
          break
        default:
          return
      }
      e.preventDefault()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/** Đếm giờ mỗi giây, tạm dừng khi tab bị ẩn. */
export function useTimer() {
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') useGame.getState().tick()
    }, 1000)
    return () => window.clearInterval(id)
  }, [])
}

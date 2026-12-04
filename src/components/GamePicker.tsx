import { type FormEvent, useEffect, useState } from 'react'
import { DIFFICULTIES, DIFFICULTY_LABEL } from '../game/format'
import { loadPack } from '../game/library'
import { useGame } from '../game/store'
import { useNewGame } from '../game/useNewGame'

export function GamePicker() {
  const current = useGame((s) => s.puzzle?.difficulty)
  const { start, goTo, loading } = useNewGame()
  const [number, setNumber] = useState('')
  const [error, setError] = useState('')
  const [total, setTotal] = useState<number | null>(null)

  // Số ván trong bộ đề của độ khó hiện tại, để gợi ý và báo lỗi khi nhập số.
  useEffect(() => {
    if (!current) return
    let cancelled = false
    loadPack(current).then((all) => {
      if (!cancelled) setTotal(all.length)
    })
    return () => {
      cancelled = true
    }
  }, [current])

  const onJump = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!current || !number) return
    const ok = await goTo(current, Number(number))
    if (!ok) {
      setError(total ? `${DIFFICULTY_LABEL[current]} chỉ có ván 1–${total}` : 'Không có ván số này')
      return
    }
    setNumber('')
    setError('')
    // Trả lại phím tắt cho bàn cờ.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }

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

      <div className="picker__row">
        <button
          type="button"
          className="control control--on picker__new"
          disabled={loading || !current}
          onClick={() => current && start(current)}
        >
          Ván mới
        </button>

        {/* noValidate: tự báo lỗi bằng tiếng Việt thay cho thông báo mặc định của trình duyệt. */}
        <form className="jump" onSubmit={onJump} noValidate>
          <input
            className="jump__input"
            type="number"
            inputMode="numeric"
            min={1}
            max={total ?? undefined}
            placeholder={total ? `Số ván 1–${total}` : 'Số ván'}
            aria-label="Đến ván số"
            value={number}
            onChange={(e) => {
              setNumber(e.target.value)
              setError('')
            }}
          />
          <button type="submit" className="control jump__go" disabled={loading || !number || !current}>
            Đi
          </button>
        </form>
      </div>

      {error && (
        <p className="jump__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

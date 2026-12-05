import type { Difficulty } from '../puzzle/types'

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
  expert: 'Chuyên gia',
  master: 'Bậc thầy',
}

export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert', 'master']

/** Định dạng số giây thành mm:ss (hoặc h:mm:ss). */
export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const mmss = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return h ? `${h}:${mmss}` : mmss
}

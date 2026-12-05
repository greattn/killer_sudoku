/**
 * Đo nhanh kết quả của từng độ khó trong PROFILES, dùng khi chỉnh tham số.
 *   node scripts/calibrate.ts
 * Mỗi đề in ra dạng kỹ thuật/số cage/số lần đoán.
 */
import { generate } from '../src/puzzle/generator.ts'
import { createRng } from '../src/puzzle/random.ts'

for (const d of ['easy', 'medium', 'hard', 'expert', 'master'] as const) {
  const rng = createRng(7)
  const t = performance.now()
  const out = Array.from({ length: 10 }, () => generate(rng, d))
  const ms = ((performance.now() - t) / out.length).toFixed(0)
  console.log(d.padEnd(7), out.map((p) => `${p.technique}/${p.cages.length}/${p.guesses}`).join(' '), `| ${ms} ms/đề`)
}

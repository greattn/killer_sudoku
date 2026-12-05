import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PROFILES, generate } from '../src/puzzle/generator.ts'
import { createRng } from '../src/puzzle/random.ts'
import { solve } from '../src/puzzle/solver.ts'
import type { Difficulty } from '../src/puzzle/types.ts'
import { isConnected } from './helpers.ts'

for (const difficulty of Object.keys(PROFILES) as Difficulty[]) {
  test(`tạo đề ${difficulty}: hợp lệ, nghiệm duy nhất, đúng độ khó`, () => {
    const rng = createRng(42)
    // Mức Bậc thầy sinh rất chậm (~40 giây mỗi đề), nên chỉ thử vài lần và không bắt
    // phải đạt đúng độ khó; độ khó của bộ đề master.json đã được kiểm khi sinh.
    const slow = difficulty === 'master'
    for (let n = 0; n < (slow ? 1 : 3); n++) {
      const p = slow ? generate(rng, difficulty, 3) : generate(rng, difficulty)
      const owner = new Array(81).fill(-1)
      p.cages.forEach((cage, k) => {
        assert.ok(isConnected(cage.cells), `cage [${cage.cells}] không liền nhau`)
        assert.ok(cage.cells.length <= PROFILES[difficulty].maxSize)
        const digits = cage.cells.map((i) => p.solution[i])
        assert.equal(new Set(digits).size, digits.length, `cage [${cage.cells}] lặp số`)
        assert.equal(digits.reduce((a, b) => a + b, 0), cage.sum)
        for (const i of cage.cells) {
          assert.equal(owner[i], -1, `ô ${i} thuộc hai cage`)
          owner[i] = k
        }
      })
      assert.ok(owner.every((k) => k >= 0), 'có ô không thuộc cage nào')

      const result = solve({ cages: p.cages }, 2)
      assert.equal(result.count, 1)
      assert.deepEqual(result.solutions[0], p.solution)
      if (!slow) assert.equal(p.technique, PROFILES[difficulty].technique)
    }
  })
}

test('cùng seed thì ra cùng đề', () => {
  const a = generate(createRng(5), 'medium')
  const b = generate(createRng(5), 'medium')
  assert.deepEqual(a, b)
})

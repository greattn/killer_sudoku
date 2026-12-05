import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { validatePuzzle } from '../src/puzzle/cages.ts'
import { type Pack, puzzleFromPack } from '../src/puzzle/pack.ts'
import { solve } from '../src/puzzle/solver.ts'
import { readJson, root } from './helpers.ts'

const files = readdirSync(join(root, 'src/puzzle/packs')).filter((f) => f.endsWith('.json'))

test('có bộ đề cho cả bốn độ khó', () => {
  assert.deepEqual(files.sort(), ['easy.json', 'expert.json', 'hard.json', 'master.json', 'medium.json'])
})

for (const file of files) {
  test(`bộ đề ${file}: mọi đề hợp lệ và có nghiệm duy nhất`, () => {
    const pack = readJson<Pack>(`src/puzzle/packs/${file}`)
    const ids = new Set<string>()
    pack.puzzles.forEach((raw, index) => {
      assert.ok(!ids.has(raw.id), `trùng id ${raw.id}`)
      ids.add(raw.id)
      const p = puzzleFromPack(raw, pack.difficulty, index)
      validatePuzzle(p)
      const result = solve({ cages: p.cages }, 2)
      assert.equal(result.count, 1, raw.id)
      assert.deepEqual(result.solutions[0], p.solution, raw.id)
    })
  })
}

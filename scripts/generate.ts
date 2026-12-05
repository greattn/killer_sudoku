/**
 * Sinh bộ đề Killer Sudoku vào src/puzzle/packs/<độ khó>.json.
 *
 *   npm run generate                          # 50 đề mỗi độ khó, seed 1
 *   npm run generate -- --count 100 --seed 7
 *   npm run generate -- --difficulty master
 *
 * Cùng seed và cùng số lượng thì luôn ra cùng bộ đề.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { generate } from '../src/puzzle/generator.ts'
import { type Pack, encodeCages } from '../src/puzzle/pack.ts'
import { createRng } from '../src/puzzle/random.ts'
import type { Difficulty } from '../src/puzzle/types.ts'

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert', 'master']
const SEED_OFFSET: Record<Difficulty, number> = {
  easy: 0,
  medium: 1_000_003,
  hard: 2_000_003,
  expert: 3_000_017,
  master: 4_000_037,
}

const { values } = parseArgs({
  options: {
    count: { type: 'string', default: '50' },
    seed: { type: 'string', default: '1' },
    difficulty: { type: 'string' },
  },
})

const count = Number(values.count)
const seed = Number(values.seed)
if (!Number.isInteger(count) || count < 1) throw new Error('--count phải là số nguyên dương')
if (!Number.isInteger(seed)) throw new Error('--seed phải là số nguyên')

const targets = values.difficulty ? [values.difficulty as Difficulty] : DIFFICULTIES
for (const d of targets) {
  if (!DIFFICULTIES.includes(d)) throw new Error(`Độ khó không hợp lệ: ${d}`)
}

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'puzzle', 'packs')
mkdirSync(outDir, { recursive: true })

for (const difficulty of targets) {
  const rng = createRng(seed + SEED_OFFSET[difficulty])
  const started = performance.now()
  const pack: Pack = { version: 1, difficulty, seed, puzzles: [] }

  for (let n = 0; n < count; n++) {
    const p = generate(rng, difficulty)
    pack.puzzles.push({
      id: `${difficulty}-${seed}-${String(n + 1).padStart(4, '0')}`,
      solution: p.solution.join(''),
      cages: encodeCages(p.cages),
      technique: p.technique,
      guesses: p.guesses,
    })
    process.stdout.write(`\r${difficulty}: ${n + 1}/${count}`)
  }

  // Mỗi đề một dòng cho dễ xem diff.
  const body = pack.puzzles.map((p) => '    ' + JSON.stringify(p)).join(',\n')
  const json = `{\n  "version": 1,\n  "difficulty": "${difficulty}",\n  "seed": ${seed},\n  "puzzles": [\n${body}\n  ]\n}\n`
  writeFileSync(join(outDir, `${difficulty}.json`), json)

  const seconds = ((performance.now() - started) / 1000).toFixed(1)
  console.log(`\r${difficulty}: ${count} đề, ${seconds}s → src/puzzle/packs/${difficulty}.json`)
}

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gradeTechnique, solve, virtualCages } from '../src/puzzle/solver.ts'
import { sudokuComSample } from './helpers.ts'

test('giải đúng ván mẫu sudoku.com và nghiệm là duy nhất', () => {
  const { solution, cages } = sudokuComSample()
  const result = solve({ cages }, 2)
  assert.equal(result.count, 1)
  assert.deepEqual(result.solutions[0], solution)
})

test('ván mẫu cần quy tắc 45 nhưng không phải đoán', () => {
  assert.deepEqual(gradeTechnique(sudokuComSample().cages), { technique: 1, guesses: 0 })
})

test('cage ảo từ quy tắc 45 có tổng khớp đáp án', () => {
  const { solution, cages } = sudokuComSample()
  const extra = virtualCages(cages)
  assert.ok(extra.length > 0)
  for (const v of extra) {
    assert.equal(v.cells.reduce((s, i) => s + solution[i], 0), v.sum, `cage ảo [${v.cells}]`)
  }
})

test('không có cage thì có nhiều nghiệm', () => {
  assert.equal(solve({ cages: [] }, 2).count, 2)
})

test('số cho sẵn mâu thuẫn thì không có nghiệm', () => {
  const givens = new Array(81).fill(0)
  givens[0] = 5
  givens[1] = 5
  assert.equal(solve({ cages: [], givens }, 2).count, 0)
})

test('tổng cage sai thì không có nghiệm', () => {
  const { cages } = sudokuComSample()
  const broken = cages.map((c, k) => (k === 0 ? { ...c, sum: c.sum + 1 } : c))
  assert.equal(solve({ cages: broken }, 2).count, 0)
})

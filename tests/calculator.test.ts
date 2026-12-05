import assert from 'node:assert/strict'
import { test } from 'node:test'
import { evaluate } from '../src/game/expression.ts'
import { cageCombinations, summarizeCombinations } from '../src/puzzle/combos.ts'

test('tính biểu thức', () => {
  assert.equal(evaluate('45 - 12 - 7'), 26)
  assert.equal(evaluate('2 + 3 * 4'), 14)
  assert.equal(evaluate('(2 + 3) * 4'), 20)
  assert.equal(evaluate('-3 + 5'), 2)
  assert.equal(evaluate('10 ÷ 4'), 2.5)
  assert.equal(evaluate('3 × 3'), 9)
  assert.equal(evaluate('0,1 + 0,2'), 0.3)
})

test('biểu thức sai thì trả về null', () => {
  for (const bad of ['', '1 +', '(1 + 2', '1 / 0', '2 ** 3', 'abc', '1 2']) {
    assert.equal(evaluate(bad), null, bad)
  }
})

test('tổ hợp cage cơ bản', () => {
  assert.deepEqual(cageCombinations(2, 3), [[1, 2]])
  assert.deepEqual(cageCombinations(2, 10), [[1, 9], [2, 8], [3, 7], [4, 6]])
  assert.deepEqual(cageCombinations(3, 24), [[7, 8, 9]])
  assert.deepEqual(cageCombinations(9, 45), [[1, 2, 3, 4, 5, 6, 7, 8, 9]])
  assert.deepEqual(cageCombinations(2, 18), [])
  assert.deepEqual(cageCombinations(0, 0), [])
})

test('bắt buộc có và loại trừ', () => {
  assert.deepEqual(cageCombinations(2, 10, [3]), [[3, 7]])
  assert.deepEqual(cageCombinations(2, 10, [], [1, 2]), [[3, 7], [4, 6]])
  assert.deepEqual(cageCombinations(3, 15, [9], [1]), [[2, 4, 9]])
  assert.deepEqual(cageCombinations(2, 10, [5], [5]), [])
})

test('tóm tắt tổ hợp', () => {
  const s = summarizeCombinations(cageCombinations(3, 23))
  assert.deepEqual(s, { always: [6, 8, 9], never: [1, 2, 3, 4, 5, 7] })
})

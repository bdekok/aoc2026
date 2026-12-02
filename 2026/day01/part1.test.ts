import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import part1 from './part1.ts'

const example = readFileSync(new URL('./example.txt', import.meta.url), 'utf8')
const expected: number | undefined = 186276

test('part 1 example', { todo: expected === undefined && 'set expected from puzzle.md' }, () => {
  assert.equal(part1(example), expected)
})

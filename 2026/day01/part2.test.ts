import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import part2 from './part2.ts'

const example = readFileSync(new URL('./example.txt', import.meta.url), 'utf8')
const expected: number | undefined = 193050

test('part 2 example', { todo: expected === undefined && 'set expected from puzzle.md' }, () => {
  assert.equal(part2(example), expected)
})

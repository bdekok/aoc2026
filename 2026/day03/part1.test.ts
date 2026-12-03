import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import part1 from './part1.ts'

const exampleSquares: [exampleFile: string, squares: number][] = [
  ['example-1.txt', 1],
  ['example-2.txt', 1],
  ['example-3.txt', 1],
  ['example-4.txt', 1],
  ['example-5.txt', 2],
  ['example-6.txt', 2],
  ['example-7.txt', 2],
  ['example-8.txt', 2],
  ['example-9.txt', 5],
  ['example-10.txt', 30],
]

for (const [exampleFile, squares] of exampleSquares) {
  test(`${exampleFile} contains ${squares} squares`, () => {
    const map = readFileSync(new URL(`./${exampleFile}`, import.meta.url), 'utf8')

    assert.equal(part1(map), squares)
  })
}

import assert from 'node:assert/strict'
import { test } from 'node:test'
import part1 from './part1.ts'

const programDistances: [program: string, distance: number][] = [
  ['roygbv', 11],
  ['vbgyor', 30],
  ['vvvvvv', 35],
]

for (const [program, distance] of programDistances) {
  test(`program ${program} travels ${distance}`, () => {
    assert.equal(part1(program), distance)
  })
}

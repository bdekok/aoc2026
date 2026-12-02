import assert from 'node:assert/strict'
import { test } from 'node:test'
import part2 from './part2.ts'

const programDistances: [program: string, distance: number][] = [
  ['rybryb', 32],
  ['vrvbvg', 33],
  ['groovyyoyo', 55],
  ['roygbvroygbvroygbv', 103],
]

for (const [program, distance] of programDistances) {
  test(`program ${program} travels ${distance}`, () => {
    assert.equal(part2(program), distance)
  })
}

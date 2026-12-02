import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { type Day, files, type Part } from './days.ts'

const SOLUTION_TEMPLATE = `export default function part1(input: string): number {
  const lines = input.trimEnd().split('\\n')

  return lines.length
}
`

function testTemplate(part: Part, exampleFile: string): string {
  return `import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import part${part} from './part${part}.ts'

const example = readFileSync(new URL('./${exampleFile}', import.meta.url), 'utf8')
const expected: number | undefined = undefined

test('part ${part} example', { todo: expected === undefined && 'set expected from puzzle.md' }, () => {
  assert.equal(part${part}(example), expected)
})
`
}

export function scaffold(day: Day, part: Part): void {
  const { solution, test, example } = files(day)
  const exampleFile = existsSync(example(part)) ? example(part) : example(1)

  if (!existsSync(solution(part))) {
    writeFileSync(solution(part), part === 1 ? SOLUTION_TEMPLATE : startFromPart1(day))
  }

  if (!existsSync(test(part))) {
    writeFileSync(test(part), testTemplate(part, basename(exampleFile)))
  }
}

function startFromPart1(day: Day): string {
  return readFileSync(files(day).solution(1), 'utf8').replaceAll('part1', 'part2')
}

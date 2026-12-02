import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'

export type Part = 1 | 2
export type Day = { year: number; day: number }
export type Hint = 'high' | 'low'
type PartHistory = { accepted?: string; wrong: { answer: string; hint?: Hint }[] }
export type History = Record<Part, PartHistory>

export type DayFiles = {
  dir: string
  puzzle: string
  input: string
  history: string
  example: (part: Part) => string
  solution: (part: Part) => string
  test: (part: Part) => string
}

export const ROOT = resolve(import.meta.dirname, '..')

const MIDNIGHT_EST_AS_UTC_HOUR = 5
const DECEMBER = 11
const YEAR_FOLDER = /^\d{4}$/
const DAY_FOLDER = /^day(\d\d)$/

export function label({ year, day }: Day): string {
  return `${year} day ${day}`
}

export function files({ year, day }: Day): DayFiles {
  const dir = join(ROOT, String(year), `day${String(day).padStart(2, '0')}`)

  return {
    dir,
    puzzle: join(dir, 'puzzle.md'),
    input: join(dir, 'input.txt'),
    history: join(dir, '.answers.json'),
    example: (part) => join(dir, part === 1 ? 'example.txt' : 'example2.txt'),
    solution: (part) => join(dir, `part${part}.ts`),
    test: (part) => join(dir, `part${part}.test.ts`),
  }
}

export function toDay(year: unknown, day: unknown): Day {
  const parsed = { year: Number(year), day: Number(day) }

  if (!(parsed.year >= 2015 && parsed.day >= 1 && parsed.day <= 25)) {
    throw new Error(`There's no puzzle for year ${year} day ${day}`)
  }

  return parsed
}

export function today(now = new Date()): Day | undefined {
  if (now.getMonth() !== DECEMBER || now.getDate() > 25) {
    return undefined
  }

  return { year: now.getFullYear(), day: now.getDate() }
}

export function assertUnlocked(day: Day): void {
  const unlock = Date.UTC(day.year, DECEMBER, day.day, MIDNIGHT_EST_AS_UTC_HOUR)
  const minutesLeft = Math.ceil((unlock - Date.now()) / 60_000)

  if (minutesLeft > 0) {
    const hours = Math.floor(minutesLeft / 60)
    throw new Error(`${label(day)} unlocks in ${hours}h ${minutesLeft % 60}m`)
  }
}

export function daysInRepo(): Day[] {
  const years = readdirSync(ROOT).filter((folder) => YEAR_FOLDER.test(folder))

  return years.flatMap((year) =>
    readdirSync(join(ROOT, year))
      .map((folder) => folder.match(DAY_FOLDER)?.[1])
      .filter((day) => day !== undefined)
      .map((day) => toDay(year, day)),
  )
}

export function dayFromCwd(): Day | undefined {
  const [year, folder] = relative(ROOT, process.cwd()).split(sep)
  const day = folder?.match(DAY_FOLDER)?.[1]

  if (!year || !YEAR_FOLDER.test(year) || !day) {
    return undefined
  }

  return toDay(year, day)
}

export function todayAndEarlierDays(): Day[] {
  const current = today()

  if (!current) {
    return []
  }

  return Array.from({ length: current.day }, (_, index) => ({
    year: current.year,
    day: current.day - index,
  }))
}

export function loadHistory(day: Day): History {
  const file = files(day).history

  if (!existsSync(file)) {
    return { 1: { wrong: [] }, 2: { wrong: [] } }
  }

  return JSON.parse(readFileSync(file, 'utf8'))
}

export function saveHistory(day: Day, history: History): void {
  writeFileSync(files(day).history, `${JSON.stringify(history, null, 2)}\n`)
}

export function stars(history: History): string {
  const star = (part: Part): string => (history[part].accepted ? '⭐' : '☆')

  return star(1) + star(2)
}

export function reasonAlreadyKnownWrong(
  { wrong }: PartHistory,
  answer: string,
): string | undefined {
  for (const previous of wrong) {
    if (previous.answer === answer) {
      return 'already rejected'
    }

    if (!isInteger(answer) || !isInteger(previous.answer)) {
      continue
    }

    const difference = BigInt(answer) - BigInt(previous.answer)

    if (previous.hint === 'high' && difference > 0n) {
      return `${previous.answer} was already too high`
    }

    if (previous.hint === 'low' && difference < 0n) {
      return `${previous.answer} was already too low`
    }
  }

  return undefined
}

function isInteger(text: string): boolean {
  return /^-?\d+$/.test(text)
}

#!/usr/bin/env node
import { fork, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { cancel, confirm, intro, isCancel, log, outro, select, spinner, text } from '@clack/prompts'
import { fetchInput, fetchPuzzle, submitAnswer } from './aoc.ts'
import {
  assertUnlocked,
  type Day,
  dayFromCwd,
  daysInRepo,
  files,
  label,
  loadHistory,
  type Part,
  ROOT,
  reasonAlreadyKnownWrong,
  saveHistory,
  stars,
  toDay,
  today,
  todayAndEarlierDays,
} from './days.ts'
import { scaffold } from './scaffold.ts'

type Solved = { answer: string; ms: number }
type MenuAction = 'fetch' | 'test' | 'run' | 'submit' | 'pick' | 'quit'

const USAGE =
  'aoc [today | fetch | sync | test [part] | run [part] | submit [part]] [--year Y] [--day D] [--force]'

const envFile = join(ROOT, '.env')

if (existsSync(envFile)) {
  process.loadEnvFile(envFile)
}

const { positionals, values: flags } = parseArgs({
  allowPositionals: true,
  options: {
    year: { type: 'string' },
    day: { type: 'string' },
    force: { type: 'boolean', default: false },
  },
})

try {
  await main(positionals[0], positionals[1])
} catch (error) {
  fail(error)
}

async function main(command: string | undefined, partArg: string | undefined): Promise<void> {
  const part = partArg === undefined ? undefined : toPart(partArg)

  switch (command) {
    case undefined:
      return menu()
    case 'today':
      return fetchAndOpen(todayOrThrow())
    case 'sync':
      return syncRepo()
    case 'fetch':
      return fetchAndOpen(await chooseDay())
    case 'test':
      return testDay(await chooseDay(), part)
    case 'run':
      return runDay(await chooseDay(), part)
    case 'submit':
      return submit(await chooseDay(), part)
    default:
      throw new Error(`Usage: ${USAGE}`)
  }
}

async function menu(): Promise<void> {
  intro('🎄 Advent of Code')
  let day = await pickDay()

  for (;;) {
    const action = await ask(
      select<MenuAction>({
        message: `${label(day)} ${stars(loadHistory(day))}  What now?`,
        options: [
          { value: 'fetch', label: '📥 Fetch & open' },
          { value: 'test', label: '🧪 Test on example' },
          { value: 'run', label: '▶️  Run on input' },
          { value: 'submit', label: '🚀 Submit' },
          { value: 'pick', label: '📅 Pick another day…' },
          { value: 'quit', label: '👋 Quit' },
        ],
      }),
    )

    if (action === 'quit') {
      outro('Good luck! ⭐')
      return
    }

    try {
      if (action === 'pick') {
        day = await pickDay()
      } else {
        await runMenuAction(action, day)
      }
    } catch (error) {
      fail(error)
    }
  }
}

async function runMenuAction(action: MenuAction, day: Day): Promise<void> {
  switch (action) {
    case 'fetch':
      return fetchAndOpen(day)
    case 'test':
      return testDay(day, await askPart(day))
    case 'run':
      return runDay(day, await askPart(day))
    case 'submit':
      return submit(day)
  }
}

async function syncRepo(): Promise<void> {
  const days = daysInRepo()

  for (const day of days) {
    await fetchDay(day)
  }

  log.success(`All ${days.length} days have their puzzle and input`)
}

async function fetchAndOpen(day: Day): Promise<void> {
  await fetchDay(day, flags.force)
  const { puzzle, solution } = files(day)
  const part = existsSync(solution(2)) ? 2 : 1

  openInEditor(puzzle, solution(part))
  log.success(`${label(day)} is ready. Go! ⭐`)
}

async function fetchDay(day: Day, force = false): Promise<void> {
  const { dir, puzzle, input } = files(day)

  if (!force && existsSync(puzzle) && existsSync(input)) {
    return
  }

  assertUnlocked(day)
  const progress = spinner()
  progress.start(`Fetching ${label(day)}`)

  try {
    mkdirSync(dir, { recursive: true })

    if (force || !existsSync(puzzle)) {
      await refreshPuzzle(day)
    }

    if (force || !existsSync(input)) {
      writeFileSync(input, await fetchInput(day))
    }

    progress.stop(`Fetched ${label(day)}`)
  } catch (error) {
    progress.error(`Couldn't fetch ${label(day)}`)
    throw error
  }
}

async function refreshPuzzle(day: Day): Promise<void> {
  const { puzzle, example } = files(day)
  const page = await fetchPuzzle(day)
  writeFileSync(puzzle, page.markdown)

  const history = loadHistory(day)

  for (const [index, answer] of page.accepted.entries()) {
    history[toPart(index + 1)].accepted = answer
  }

  saveHistory(day, history)

  for (const [index, code] of page.examples.entries()) {
    const part = toPart(index + 1)

    if (code && !existsSync(example(part))) {
      writeFileSync(example(part), code)
    }

    scaffold(day, part)
  }
}

async function testDay(day: Day, part?: Part): Promise<void> {
  await fetchDay(day)
  const tests = unlockedParts(day, part).map((p) => files(day).test(p))

  spawnSync(process.execPath, ['--test', ...tests], { stdio: 'inherit' })
}

async function runDay(day: Day, part?: Part): Promise<void> {
  await fetchDay(day)

  for (const p of unlockedParts(day, part)) {
    const { answer, ms } = await solveInFreshProcess(day, p)
    log.info(`Part ${p}: ${answer}   (${ms.toFixed(1)} ms)`)
  }
}

async function submit(day: Day, requested?: Part): Promise<void> {
  await fetchDay(day)
  const history = loadHistory(day)
  const part = requested ?? nextUnsolvedPart(day)
  const accepted = history[part].accepted

  if (accepted) {
    log.info(`Part ${part} is already solved: ${accepted}`)
    return
  }

  unlockedParts(day, part)
  const { answer } = await solveInFreshProcess(day, part)
  const reason = reasonAlreadyKnownWrong(history[part], answer)

  if (reason) {
    log.warn(`Not submitting ${answer}: ${reason}`)
    return
  }

  const message = `Submit ${answer} for ${label(day)} part ${part}?`

  if (!(await ask(confirm({ message, initialValue: false })))) {
    return
  }

  const verdict = await submitAnswer(day, part, answer)

  if (verdict.wrong) {
    history[part].wrong.push({ answer, hint: verdict.hint })
  }

  if (verdict.correct) {
    history[part].accepted = answer
  }

  saveHistory(day, history)

  if (!verdict.correct) {
    log.error(verdict.message)
    return
  }

  if (part === 2) {
    log.success('⭐⭐ Day complete!')
    return
  }

  log.success('⭐ Correct! Fetching part 2…')
  await refreshPuzzle(day)
  openInEditor(files(day).solution(2))
}

function nextUnsolvedPart(day: Day): Part {
  return loadHistory(day)[1].accepted ? 2 : 1
}

function solveInFreshProcess(day: Day, part: Part): Promise<Solved> {
  const { solution, input } = files(day)

  return new Promise((resolve, reject) => {
    let solved: Solved | undefined
    const child = fork(join(import.meta.dirname, 'solve.ts'), [solution(part), input])
    child.once('message', (result) => {
      solved = result as Solved
    })

    child.once('exit', (code) => {
      if (solved) {
        resolve(solved)
      } else {
        reject(new Error(`Part ${part} exited (${code}) without an answer`))
      }
    })
  })
}

function unlockedParts(day: Day, part?: Part): Part[] {
  const unlocked = ([1, 2] as const).filter((p) => existsSync(files(day).solution(p)))

  if (part && !unlocked.includes(part)) {
    throw new Error(`Part ${part} isn't unlocked yet`)
  }

  return part ? [part] : unlocked
}

async function chooseDay(): Promise<Day> {
  if (flags.year || flags.day) {
    return toDay(flags.year ?? new Date().getFullYear(), flags.day)
  }

  return dayFromCwd() ?? pickDay()
}

async function pickDay(): Promise<Day> {
  const choice = await ask(
    select<Day | 'other'>({
      message: 'Which day?',
      options: [
        ...todayAndEarlierDays().map((day, index) => ({
          value: day,
          label: `${label(day)}  ${stars(loadHistory(day))}`,
          hint: index === 0 ? 'today' : undefined,
        })),
        { value: 'other', label: 'Another year…' },
      ],
    }),
  )

  if (choice !== 'other') {
    return choice
  }

  const lastYear = String(new Date().getFullYear() - 1)
  const year = await ask(text({ message: 'Year?', placeholder: lastYear, defaultValue: lastYear }))
  const day = await ask(text({ message: 'Day?' }))

  return toDay(year, day)
}

async function askPart(day: Day): Promise<Part | undefined> {
  if (!existsSync(files(day).solution(2))) {
    return 1
  }

  return ask(
    select<Part | undefined>({
      message: 'Which part?',
      options: [
        { value: undefined, label: 'Both' },
        { value: 1, label: 'Part 1' },
        { value: 2, label: 'Part 2' },
      ],
    }),
  )
}

function todayOrThrow(): Day {
  const day = today()

  if (!day) {
    throw new Error('No puzzle today. Use: aoc fetch --year Y --day D')
  }

  return day
}

function toPart(value: unknown): Part {
  if (value !== 1 && value !== 2 && value !== '1' && value !== '2') {
    throw new Error(`Part must be 1 or 2, not "${value}"`)
  }

  return Number(value) as Part
}

function openInEditor(...paths: string[]): void {
  spawnSync('code', ['-r', ...paths], { stdio: 'ignore' })
}

async function ask<T>(prompt: Promise<T>): Promise<Exclude<T, symbol>> {
  const answer = await prompt

  if (isCancel(answer)) {
    cancel('Bye!')
    process.exit(0)
  }

  return answer as Exclude<T, symbol>
}

function fail(error: unknown): void {
  log.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}

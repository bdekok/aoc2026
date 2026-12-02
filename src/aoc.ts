import { execFileSync } from 'node:child_process'
import { load } from 'cheerio'
import TurndownService from 'turndown'
import { type Day, type Hint, type Part, ROOT } from './days.ts'

export type Puzzle = {
  markdown: string
  examples: string[]
  accepted: string[]
}

export type Verdict = {
  message: string
  correct: boolean
  wrong: boolean
  hint?: Hint
}

const SELECTORS = {
  loginLink: 'a[href*="/auth/login"]',
  link: 'a[href]',
  puzzlePart: 'article.day-desc',
  partHeading: 'h2',
  example: 'pre',
  inlineCode: 'code',
  highlight: 'em',
  acceptedAnswer: 'p:contains("Your puzzle answer was") code',
  submitReply: 'article',
} as const

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
})
  .addRule('day-title-or-part-heading', {
    filter: SELECTORS.partHeading,
    replacement: (_, node) => {
      const title = (node.textContent ?? '').replace(/^-+ | -+$/g, '')
      const level = title.startsWith('Day') ? '#' : '##'

      return `\n\n${level} ${title}\n\n`
    },
  })
  .addRule('highlight-as-bold', {
    filter: SELECTORS.highlight,
    replacement: (content) => `**${content}**`,
  })
  .addRule('highlighted-code-as-bold', {
    filter: (node) =>
      node.nodeName.toLowerCase() === SELECTORS.inlineCode &&
      node.getElementsByTagName(SELECTORS.highlight).length > 0,
    replacement: (_, node) => `**\`${node.textContent}\`**`,
  })

export function puzzleUrl({ year, day }: Day): string {
  return `https://adventofcode.com/${year}/day/${day}`
}

export async function fetchPuzzle(day: Day): Promise<Puzzle> {
  const url = puzzleUrl(day)
  const $ = load(await request(url))

  if ($(SELECTORS.loginLink).length > 0) {
    throw new Error('Not logged in: refresh AOC_SESSION in .env')
  }

  $(SELECTORS.link).attr('href', (_, href) => new URL(href, url).href)
  const parts = $(SELECTORS.puzzlePart).toArray()
  const markdown = parts.map((part) => turndown.turndown($.html(part))).join('\n\n')
  const accepted = $(SELECTORS.acceptedAnswer).toArray()

  return {
    markdown: `${markdown}\n\n[Open on adventofcode.com](${url})\n`,
    examples: parts.map((part) => $(part).find(SELECTORS.example).first().text()),
    accepted: accepted.map((code) => $(code).text()),
  }
}

export function fetchInput(day: Day): Promise<string> {
  return request(`${puzzleUrl(day)}/input`)
}

export async function submitAnswer(day: Day, part: Part, answer: string): Promise<Verdict> {
  const form = new URLSearchParams({ level: String(part), answer })
  const $ = load(await request(`${puzzleUrl(day)}/answer`, form))
  const message = $(SELECTORS.submitReply).first().text().replace(/\s+/g, ' ').trim()

  return {
    message,
    correct: message.includes("That's the right answer"),
    wrong: message.includes("That's not the right answer"),
    hint: message.match(/too (high|low)/)?.[1] as Hint | undefined,
  }
}

async function request(url: string, form?: URLSearchParams): Promise<string> {
  if (!process.env.AOC_SESSION) {
    throw new Error('Set AOC_SESSION in .env (see .env.example)')
  }

  const headers: Record<string, string> = {
    cookie: `session=${process.env.AOC_SESSION}`,
    'user-agent': userAgent(),
  }

  if (form) {
    headers['content-type'] = 'application/x-www-form-urlencoded'
  }

  const response = await fetch(url, {
    method: form ? 'POST' : 'GET',
    body: form?.toString(),
    redirect: 'manual',
    headers,
  })

  if (response.status === 404) {
    throw new Error(`${url} doesn't exist (yet)`)
  }

  if (form && response.status >= 300 && response.status < 400) {
    throw new Error(
      `AoC redirected the submission (${response.status}): check the puzzle page before trying again`,
    )
  }

  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}: is AOC_SESSION still valid?`)
  }

  return response.text()
}

function userAgent(): string {
  try {
    const remote = execFileSync('git', ['remote', 'get-url', 'origin'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    const withoutCredentials = remote.trim().replace(/\/\/[^/@]*@/, '//')

    return `aoc-toolset (+${withoutCredentials})`
  } catch {
    throw new Error('Add a git remote first (git remote add origin …): AoC wants to know who calls')
  }
}

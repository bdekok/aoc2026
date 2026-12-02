# aoc

Fetch, read, solve and submit [Advent of Code](https://adventofcode.com) puzzles from the terminal.

## Setup

```sh
nvm use
npm install
npm link                      # installs the `aoc` command
cp .env.example .env          # then paste your adventofcode.com session cookie
git remote add origin <url>   # sent as User-Agent, as AoC asks automated tools to do
```

## Usage

```sh
aoc                 # interactive menu
aoc today           # fetch today's puzzle and open it in VS Code
aoc fetch           # pick a day (or --year 2023 --day 5)
aoc sync            # on a fresh clone: fetch puzzles and inputs for every day folder
aoc test [part]     # run the day's tests against the example
aoc run [part]      # run your solution on the real input
aoc submit [part]   # submit, after confirming; part 2 appears once part 1 is right
```

Inside `2026/day02/` commands work on that day; elsewhere they ask. Add `--force` to fetch again.

Each day gets `part1.ts` and `part1.test.ts` (committed), plus `puzzle.md`, `input.txt`,
`example.txt` and `.answers.json` (gitignored, since AoC asks not to redistribute them).

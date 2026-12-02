import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const [solution = '', input = ''] = process.argv.slice(2)
const { default: solve } = await import(pathToFileURL(solution).href)

const start = performance.now()
const answer = await solve(readFileSync(input, 'utf8'))
const ms = performance.now() - start

process.send?.({ answer: String(answer), ms }, () => process.disconnect())

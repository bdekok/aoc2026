const colors = 'roygbv'

function distance(from: string, to: string): number {
  const steps = (colors.indexOf(to) - colors.indexOf(from) + colors.length) % colors.length

  return steps === 0 ? colors.length : steps
}

function furthestColor(position: string, remaining: string[]): string {
  let best = remaining[0] ?? ''

  for (const color of remaining) {
    if (distance(position, color) > distance(position, best)) {
      best = color
    }
  }

  return best
}

export default function part2(input: string): number {
  const remaining = input.trim().split('')
  let position = 'r'
  let total = 0

  while (remaining.length > 0) {
    const best = furthestColor(position, remaining)

    total += distance(position, best)
    position = best
    remaining.splice(remaining.indexOf(best), 1)
  }

  return total
}

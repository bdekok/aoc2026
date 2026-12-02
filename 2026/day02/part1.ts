const repeatedPattern = 'roygbv' as const
const patternLength = repeatedPattern.length

type PatternChar = (typeof repeatedPattern)[number]

function calculateSteps(from: PatternChar, to: PatternChar): number {
  return (
    (repeatedPattern.indexOf(to) - repeatedPattern.indexOf(from) + patternLength) % patternLength
  )
}

export default function part2(input: string): number {
  const lines = input.trimEnd().split('\n').join('')

  let position: (typeof repeatedPattern)[number] = repeatedPattern[0]!
  let distance = 0

  for (const char of lines) {
    const steps = calculateSteps(position, char)

    if (steps === 0) {
      distance += patternLength
      continue
    }

    distance += steps
    position = char
  }
  return distance
}

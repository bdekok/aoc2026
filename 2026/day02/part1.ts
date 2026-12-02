const colors = 'roygbv' as const

function calculateSteps(from: string, to: string): number {
  return (colors.indexOf(to) - colors.indexOf(from) + colors.length) % colors.length
}

export default function part1(input: string): number {
  const lines = input.trimEnd().split('\n').join('')

  let position = 'r'
  let distance = 0

  for (const char of lines) {
    const steps = calculateSteps(position, char)

    if (steps === 0) {
      distance += colors.length
      continue
    }

    distance += steps
    position = char
  }
  return distance
}

const tree = '#'

export default function part1(input: string): number {
  const lines = input
    .trimEnd()
    .split('\n')
    .map((line) => line.split(''))

  let total = 0

  for (const [y, line] of lines.entries()) {
    for (const [x, char] of line.entries()) {
      if (char !== tree) {
        continue
      }
      const squares = findSquares(lines, x, y, [], [])
      total += squares.length
    }
  }
  return total
}

const findSquares = (
  lines: string[][],
  x: number,
  y: number,
  skipRight: number[],
  skipDown: number[],
): [topLeft: number, topRight: number, bottomRight: number, bottomLeft: number][] => {
  const squareStack = []

  let square = findSquare(lines, x, y, skipRight, skipDown)

  while (square[1] !== -1) {
    skipRight.push(square[1])

    if (square.every((r) => r !== -1)) {
      squareStack.push(square)
    }

    square = findSquare(lines, x, y, skipRight, skipDown)
  }
  return squareStack
}

const findSquare = (
  lines: string[][],
  x: number,
  y: number,
  skipRight: number[],
  skipDown: number[],
): [topLeft: number, topRight: number, bottomRight: number, bottomLeft: number] => {
  const line = lines[y] ?? []

  const topRight = traverseXuntilTree(line, x + 1, skipRight, 'right')

  if (topRight === -1) {
    return [-1, -1, -1, -1]
  }

  const size = topRight - x
  const bottomY = traverseYUntilTree(lines, y + size, x, skipDown, 'down')
  const bottomLeft = bottomY === y + size ? bottomY : -1
  const bottomRight = lines[y + size]?.[topRight] === tree ? y + size : -1

  return [x, topRight, bottomRight, bottomLeft]
}

const traverseXuntilTree = (
  line: string[],
  startX: number,
  skipIndexes: number[],
  direction: 'right' | 'left',
): number => {
  const directionMultiplier = direction === 'right' ? 1 : -1

  let x = startX
  while (x >= 0 && x < line.length) {
    if (skipIndexes.includes(x)) {
      x = x + directionMultiplier
      continue
    }
    if (line[x] === tree) {
      return x
    }
    x = x + directionMultiplier
  }
  return -1
}

const traverseYUntilTree = (
  lines: string[][],
  startY: number,
  x: number,
  skipIndexes: number[],
  direction: 'down' | 'up',
): number => {
  const directionMultiplier = direction === 'down' ? 1 : -1

  let y = startY
  while (y >= 0 && y < lines.length) {
    if (skipIndexes.includes(y)) {
      y = y + directionMultiplier
      continue
    }
    if (lines[y]?.[x] === tree) {
      return y
    }
    y = y + directionMultiplier
  }
  return -1
}

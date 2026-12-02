const countNumbers = (acc: Record<string, number>, line: string): Record<string, number> => {
  if (acc[line]) {
    acc[line]++
  } else {
    acc[line] = 1
  }
  return acc
}

export default function part1(input: string): number {
  const lines = input.trimEnd().split('\n')

  const countPerNumber = lines.reduce(countNumbers, {})
  const threeMostCommon = Object.entries(countPerNumber)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([key, _]) => Number(key))

  const multiply = (acc: number, val: number): number => acc * val

  // console.log({ threeMostCommon, countPerNumber })
  return threeMostCommon.reduce(multiply, 1)
}

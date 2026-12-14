export type Row = Record<string, string>

export function parseCsv(text: string): Row[] {
  const lines = text.trim().split(/\r?\n/)
  const headers = lines[0].split(',')
  return lines.slice(1).filter(Boolean).map((line) => {
    const cells = line.split(',')
    return Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? '']))
  })
}

export function pct(value: number) {
  return `${(value * 100).toFixed(1)}%`
}

export function money(value: number) {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'

export function points(current: number, base: number) {
  const delta = (current - base) * 100
  if (Math.abs(delta) < 0.05) return 'in line with the full file'
  return `${Math.abs(delta).toFixed(1)} points ${delta > 0 ? 'above' : 'below'} the full file`
}

export function binEdges(values: number[], count: number) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const step = (max - min) / count || 1
  return Array.from({ length: count + 1 }, (_, index) => (index === count ? max : min + index * step))
}

export function inBin(value: number, edges: number[], index: number | null) {
  if (index === null) return true
  const last = edges.length - 2
  const start = edges[index]
  const end = edges[index + 1]
  return index === last ? value >= start && value <= end : value >= start && value < end
}

export function bandLabel(edges: number[], index: number, asMoney = false) {
  const fmt = (n: number) => (asMoney ? `$${Math.round(n).toLocaleString('en-US')}` : String(Math.round(n)))
  return `${fmt(edges[index])}–${fmt(edges[index + 1])}`
}

export type BarItem = { id: string; label: string; value: number; hint: string }
export type HeatCell = { row: string; col: string; text: string; title: string; level: number }
export type TrendPoint = { id: string; label: string; value: number; hint: string }
export type Tile = { id: string; label: string; value: string; hint: string }
export type Col = { key: string; label: string }
export type GridRow = { id: string; cells: Record<string, string>; detail: string }

export function Page({
  accent,
  heat,
  eyebrow,
  title,
  lede,
  notice,
  github,
  pills,
  onReset,
  kpis,
  reading,
  children,
}: {
  accent: string
  heat: string
  eyebrow: string
  title: string
  lede: string
  notice: string
  github: string
  pills: { label: string; clear: () => void }[]
  onReset: () => void
  kpis: { label: string; value: string; hint: string }[]
  reading: string
  children: ReactNode
}) {
  return (
    <div className="page" style={{ '--accent': accent, '--heat': heat } as CSSProperties}>
      <header className="hero">
        <div className="hero-top">
          <p className="eyebrow">{eyebrow}</p>
          <span className="live"><i /> Live</span>
        </div>
        <div className="hero-row">
          <div>
            <h1>{title}</h1>
            <p className="lede">{lede}</p>
          </div>
          <button className="reset" type="button" onClick={onReset}>Reset view</button>
        </div>
        <p className="notice">{notice}</p>
      </header>
      <div className="pills">
        {pills.length === 0 ? <p>Click a bar, a month, or a cell. Filters stack.</p> : pills.map((item) => (
          <button key={item.label} type="button" onClick={item.clear}>{item.label} ×</button>
        ))}
      </div>
      <section className="kpis">
        {kpis.map((item) => (
          <article key={item.label}>
            <span>{item.label}</span>
            <b>{item.value}</b>
            <small>{item.hint}</small>
          </article>
        ))}
      </section>
      <div className="grid">{children}</div>
      <section className="reading">
        <h2>What this slice says</h2>
        <p>{reading}</p>
      </section>
      <footer>
        <a href={github}>View the analysis on GitHub</a>
        <span>Chitrang · synthetic portfolio data</span>
      </footer>
    </div>
  )
}

export function Card({ title, hint, wide, children }: { title: string; hint?: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className={wide ? 'card wide' : 'card'}>
      <header>
        <h2>{title}</h2>
        {hint ? <p>{hint}</p> : null}
      </header>
      {children}
    </section>
  )
}

export function Bars({ items, active, onPick }: { items: BarItem[]; active: string; onPick: (id: string) => void }) {
  const max = Math.max(...items.map((item) => item.value), 1)
  return (
    <div className="bars">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={active === item.id ? 'on' : ''}
          aria-pressed={active === item.id}
          onClick={() => onPick(active === item.id ? 'All' : item.id)}
        >
          <span className="name">{item.label}</span>
          <span className="track"><span style={{ width: `${(item.value / max) * 100}%` }} /></span>
          <span className="hint">{item.hint}</span>
        </button>
      ))}
    </div>
  )
}

export function Trend({ points, active, onPick }: { points: TrendPoint[]; active: string; onPick: (id: string) => void }) {
  const max = Math.max(...points.map((point) => point.value), 1)
  return (
    <div className="cols">
      {points.map((point) => (
        <button
          key={point.id}
          type="button"
          className={active === point.id ? 'on' : ''}
          aria-pressed={active === point.id}
          title={point.hint}
          onClick={() => onPick(active === point.id ? 'All' : point.id)}
        >
          <span className="bar" style={{ height: `${Math.max(8, (point.value / max) * 148)}px` }} />
          <small>{point.label}</small>
        </button>
      ))}
    </div>
  )
}

export function Tiles({ items, active, onPick }: { items: Tile[]; active: string; onPick: (id: string) => void }) {
  return (
    <div className="tiles">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={active === item.id ? 'on' : ''}
          aria-pressed={active === item.id}
          onClick={() => onPick(active === item.id ? 'All' : item.id)}
        >
          <b>{item.value}</b>
          <span>{item.label}</span>
          <small>{item.hint}</small>
        </button>
      ))}
    </div>
  )
}

export function Heat({
  rowLabels,
  colLabels,
  cells,
  active,
  dense,
  onPick,
}: {
  rowLabels: string[]
  colLabels: string[]
  cells: HeatCell[]
  active: string
  dense?: boolean
  onPick: (row: string, col: string) => void
}) {
  const lookup = new Map(cells.map((cell) => [`${cell.row}|${cell.col}`, cell]))
  return (
    <div className="heat-wrap">
      <div
        className={dense ? 'heat dense' : 'heat'}
        style={{
          gridTemplateColumns: dense
            ? `92px repeat(${colLabels.length}, minmax(32px, 1fr))`
            : `132px repeat(${colLabels.length}, minmax(72px, 1fr))`,
        }}
      >
        <span />
        {colLabels.map((col) => <span key={col} className="heat-h">{col}</span>)}
        {rowLabels.map((row) => (
          <span key={row} className="heat-row">
            <span className="heat-h row">{row}</span>
            {colLabels.map((col) => {
              const cell = lookup.get(`${row}|${col}`)
              const level = cell?.level ?? 0
              const key = `${row}|${col}`
              return (
                <button
                  key={key}
                  type="button"
                  className={active === key ? 'cell on' : level > 0.72 ? 'cell hot' : 'cell'}
                  style={{ '--a': String(level) } as CSSProperties}
                  title={cell?.title ?? 'No rows'}
                  aria-pressed={active === key}
                  onClick={() => onPick(row, col)}
                >
                  {cell?.text ?? '—'}
                </button>
              )
            })}
          </span>
        ))}
      </div>
    </div>
  )
}

function asNumber(value: string) {
  const cleaned = value.replace(/[$,]/g, '')
  if (!/^-?\d/.test(cleaned)) return null
  const n = Number(cleaned.replace(/[^0-9.-]/g, ''))
  return Number.isFinite(n) ? n : null
}

export function Grid({
  columns,
  rows,
  toneKey,
  badValues = ['Yes', 'True'],
  resetKey,
}: {
  columns: Col[]
  rows: GridRow[]
  toneKey?: string
  badValues?: string[]
  resetKey: string
}) {
  const [q, setQ] = useState('')
  const [sortKey, setSortKey] = useState(columns[0]?.key ?? '')
  const [dir, setDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(0)
  const [picked, setPicked] = useState('')
  const pageSize = 8

  useEffect(() => {
    setPage(0)
    setPicked('')
  }, [resetKey, q, sortKey, dir])

  const view = useMemo(() => {
    const query = q.trim().toLowerCase()
    const matched = rows.filter((row) => Object.values(row.cells).some((value) => value.toLowerCase().includes(query)))
    return [...matched].sort((a, b) => {
      const av = a.cells[sortKey] ?? ''
      const bv = b.cells[sortKey] ?? ''
      const an = asNumber(av)
      const bn = asNumber(bv)
      const cmp = an !== null && bn !== null ? an - bn : av.localeCompare(bv)
      return dir === 'asc' ? cmp : -cmp
    })
  }, [dir, q, rows, sortKey])

  const pages = Math.max(1, Math.ceil(view.length / pageSize))
  const safePage = Math.min(page, pages - 1)
  const slice = view.slice(safePage * pageSize, safePage * pageSize + pageSize)
  const open = slice.find((row) => row.id === picked)

  function sortBy(key: string) {
    if (sortKey === key) setDir(dir === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setDir('desc') }
  }

  return (
    <div>
      <div className="tools">
        <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search this slice" aria-label="Search rows" />
        <span>{view.length.toLocaleString()} rows</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key}>
                  <button type="button" onClick={() => sortBy(column.key)}>
                    {column.label}{sortKey === column.key ? (dir === 'asc' ? ' ↑' : ' ↓') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.map((row) => {
              const flag = toneKey ? row.cells[toneKey] : ''
              const bad = badValues.includes(flag)
              return (
                <tr key={row.id} className={picked === row.id ? 'on' : bad ? 'bad' : ''} onClick={() => setPicked(picked === row.id ? '' : row.id)}>
                  {columns.map((column) => <td key={column.key}>{row.cells[column.key]}</td>)}
                </tr>
              )
            })}
            {slice.length === 0 && (
              <tr><td colSpan={columns.length}>No rows match. Clear a filter or the search.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="tools">
        <span>{safePage + 1} / {pages}</span>
        <div className="pager">
          <button type="button" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>Previous</button>
          <button type="button" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)}>Next</button>
        </div>
      </div>
      {open && <p className="detail">{open.detail}</p>}
    </div>
  )
}

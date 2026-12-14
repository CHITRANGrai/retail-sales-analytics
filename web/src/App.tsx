import { useMemo, useState } from 'react'
import ordersRaw from '../../sales_raw.csv?raw'
import rfmRaw from '../../rfm_segments.csv?raw'
import { parseCsv, pct } from './csv.ts'
import { Bars, Card, Grid, Heat, Page, Tiles, Trend, type GridRow } from './ui.tsx'

type Order = {
  id: string
  customer: string
  date: string
  category: string
  region: string
  revenue: number
  month: string
  segment: string
}

const segmentByCustomer = new Map(parseCsv(rfmRaw).map((row) => [row.customer_id, row.segment]))
const seen = new Set<string>()
let dropped = 0
const rows: Order[] = []
for (const row of parseCsv(ordersRaw)) {
  if (!row.region || !row.quantity || !row.unit_price || !row.category || !row.order_date || seen.has(row.order_id)) {
    dropped += 1
    continue
  }
  seen.add(row.order_id)
  rows.push({
    id: row.order_id,
    customer: row.customer_id,
    date: row.order_date,
    category: row.category,
    region: row.region,
    revenue: Number(row.quantity) * Number(row.unit_price),
    month: row.order_date.slice(0, 7),
    segment: segmentByCustomer.get(row.customer_id) ?? 'Unscored',
  })
}
const rawCount = rows.length + dropped
const categories = ['Clothing', 'Home & Kitchen', 'Electronics', 'Books', 'Sports']
const regions = ['North', 'South', 'East', 'West']
const segments = ['Champions', 'Regular', 'At Risk']
const months = [...new Set(rows.map((row) => row.month))].sort()
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fileRevenue = rows.reduce((sum, row) => sum + row.revenue, 0)

function shortMoney(value: number) {
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`
  if (abs >= 1000) return `$${(value / 1000).toFixed(1)}k`
  return `$${Math.round(value)}`
}
function sum(group: Order[]) {
  return group.reduce((total, row) => total + row.revenue, 0)
}
function monthLabel(key: string) {
  return MONTHS[Number(key.slice(5, 7)) - 1]
}

export default function App() {
  const [category, setCategory] = useState('All')
  const [region, setRegion] = useState('All')
  const [segment, setSegment] = useState('All')
  const [month, setMonth] = useState('All')

  const pass = (row: Order, skip: string) => (
    (skip === 'category' || category === 'All' || row.category === category) &&
    (skip === 'region' || region === 'All' || row.region === region) &&
    (skip === 'segment' || segment === 'All' || row.segment === segment) &&
    (skip === 'month' || month === 'All' || row.month === month)
  )
  const filtered = useMemo(() => rows.filter((row) => pass(row, '')), [category, month, region, segment])
  const revenue = sum(filtered)
  const aov = revenue / Math.max(filtered.length, 1)
  const customers = new Set(filtered.map((row) => row.customer)).size
  const categoryRows = rows.filter((row) => pass(row, 'category'))
  const regionRows = rows.filter((row) => pass(row, 'region'))
  const segmentRows = rows.filter((row) => pass(row, 'segment'))
  const monthRows = rows.filter((row) => pass(row, 'month'))
  const matrixRows = rows.filter((row) => (segment === 'All' || row.segment === segment) && (month === 'All' || row.month === month))
  const byCategory = categories.map((name) => {
    const group = categoryRows.filter((row) => row.category === name)
    return { id: name, label: name, value: sum(group), hint: `${group.length} orders` }
  })
  const byRegion = regions.map((name) => {
    const group = regionRows.filter((row) => row.region === name)
    return { id: name, label: name, value: sum(group), hint: `${group.length} orders` }
  })
  const byMonth = months.map((name) => {
    const group = monthRows.filter((row) => row.month === name)
    const total = sum(group)
    return { id: name, label: monthLabel(name), value: total, hint: `${monthLabel(name)} ${shortMoney(total)}` }
  })
  const tiles = segments.map((name) => {
    const group = segmentRows.filter((row) => row.segment === name)
    return {
      id: name,
      label: name,
      value: new Set(group.map((row) => row.customer)).size.toLocaleString(),
      hint: `${shortMoney(sum(group))} revenue`,
    }
  })
  const maxHeat = Math.max(...categories.flatMap((rowName) => regions.map((colName) => sum(matrixRows.filter((row) => row.category === rowName && row.region === colName)))), 1)
  const cells = categories.flatMap((rowName) => regions.map((colName) => {
    const group = matrixRows.filter((row) => row.category === rowName && row.region === colName)
    const total = sum(group)
    return { row: rowName, col: colName, text: group.length ? shortMoney(total) : '—', title: `${group.length} orders, ${shortMoney(total)}`, level: total / maxHeat }
  }))
  const topCategory = [...byCategory].sort((a, b) => b.value - a.value)[0]
  const gridRows: GridRow[] = filtered.map((row) => ({
    id: row.id,
    cells: {
      id: row.id,
      date: row.date,
      customer: row.customer,
      category: row.category,
      region: row.region,
      segment: row.segment,
      revenue: row.revenue.toFixed(2),
    },
    detail: `Order ${row.id} on ${row.date}: customer ${row.customer}, ${row.category} in the ${row.region}, segment ${row.segment}, revenue $${row.revenue.toFixed(2)}.`,
  }))
  const pills = [
    category !== 'All' ? { label: category, clear: () => setCategory('All') } : null,
    region !== 'All' ? { label: region, clear: () => setRegion('All') } : null,
    segment !== 'All' ? { label: segment, clear: () => setSegment('All') } : null,
    month !== 'All' ? { label: monthLabel(month), clear: () => setMonth('All') } : null,
  ].filter((item) => item !== null)

  return (
    <Page
      accent="#047857"
      heat="#0f766e"
      eyebrow="Retail analytics"
      title="Sales and RFM desk"
      lede="Revenue by category, region, and month, with Champions, Regular, and At Risk from the RFM file. Click any tile and the other charts follow."
      notice={`Synthetic orders. ${dropped.toLocaleString()} raw rows were dropped for a blank region or a duplicate order id. KPIs use the remaining ${rows.length.toLocaleString()} of ${rawCount.toLocaleString()}.`}
      github="https://github.com/CHITRANGrai/retail-sales-analytics"
      pills={pills}
      onReset={() => { setCategory('All'); setRegion('All'); setSegment('All'); setMonth('All') }}
      kpis={[
        { label: 'Orders', value: filtered.length.toLocaleString(), hint: `${pct(filtered.length / rows.length)} of the cleaned file` },
        { label: 'Revenue', value: shortMoney(revenue), hint: `${pct(revenue / fileRevenue)} of cleaned revenue` },
        { label: 'Average order', value: `$${aov.toFixed(0)}`, hint: 'Revenue divided by orders' },
        { label: 'Customers', value: customers.toLocaleString(), hint: 'Distinct ids in this slice' },
      ]}
      reading={filtered.length
        ? `This view has ${filtered.length.toLocaleString()} orders and ${shortMoney(revenue)} in revenue, an average order of $${aov.toFixed(2)} across ${customers.toLocaleString()} customers. ${topCategory ? `${topCategory.label} is the largest category still open, at ${shortMoney(topCategory.value)}.` : ''}`
        : 'No rows match these filters. Clear a pill or reset the view.'}
    >
      <Card title="RFM segment" hint="The big number is customers. Click a segment to keep those orders." wide>
        <Tiles items={tiles} active={segment} onPick={setSegment} />
      </Card>
      <Card title="Category × region" hint="Cell color follows revenue." wide>
        <Heat
          rowLabels={categories}
          colLabels={regions}
          cells={cells}
          active={category !== 'All' && region !== 'All' ? `${category}|${region}` : ''}
          onPick={(rowName, colName) => {
            if (category === rowName && region === colName) { setCategory('All'); setRegion('All') }
            else { setCategory(rowName); setRegion(colName) }
          }}
        />
      </Card>
      <Card title="Category">
        <Bars items={byCategory.map((item) => ({ ...item, hint: `${shortMoney(item.value)} · ${item.hint}` }))} active={category} onPick={setCategory} />
      </Card>
      <Card title="Region">
        <Bars items={byRegion.map((item) => ({ ...item, hint: `${shortMoney(item.value)} · ${item.hint}` }))} active={region} onPick={setRegion} />
      </Card>
      <Card title="Month" wide hint="Column height is revenue after the other filters.">
        <Trend points={byMonth} active={month} onPick={setMonth} />
      </Card>
      <Card title="Orders in this view" wide>
        <Grid
          resetKey={pills.map((item) => item.label).join('|') || 'all'}
          columns={[{ key: 'id', label: 'Order' }, { key: 'date', label: 'Date' }, { key: 'customer', label: 'Customer' }, { key: 'category', label: 'Category' }, { key: 'region', label: 'Region' }, { key: 'segment', label: 'Segment' }, { key: 'revenue', label: 'Revenue' }]}
          rows={gridRows}
        />
      </Card>
    </Page>
  )
}

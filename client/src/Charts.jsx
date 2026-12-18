import { ChartNoAxesColumn, CircleCheck, CircleDot, Clock3, Layers } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts'

const colors = {
  total: '#7359ed', Open: '#4488f6', 'In Progress': '#f6a623', Resolved: '#18b68b',
  Low: '#46bfaa', Medium: '#5796fa', High: '#ffab47', Critical: '#f36978',
}
const metrics = [
  ['total', Layers, 'Total incidents'], ['Open', CircleDot], ['In Progress', Clock3], ['Resolved', CircleCheck],
]
const tick = { fontSize: 12, fill: '#68758b' }
const entries = counts => Object.entries(counts).map(([name, value]) => ({ name, value, fill: colors[name] }))

export function Summary({ stats }) {
  return (
    <section className="metrics" aria-label="Incident overview">
      {metrics.map(([key, Icon, label = key], index) => {
        const color = colors[key]
        return (
          <Link className="panel metric" key={key} style={{ '--accent': color }}
            to={key === 'total' ? '/incidents' : '/incidents?status=' + encodeURIComponent(key)}>
            <span className="metric-title"><span><Icon size={19} /></span>{label}</span>
            <strong>{(stats.status[key] ?? stats.total).toLocaleString()}</strong>
            <div className="sparkline" aria-hidden="true" title="Created per day over 14 days, grouped by current status">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={stats.daily} margin={{ top: 4, right: 2, bottom: 1, left: 2 }} accessibilityLayer={false}>
                  <defs>
                    <linearGradient id={'fade' + index} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity={0.24} />
                      <stop offset="100%" stopColor={color} stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <Area dataKey={key} type="monotone" stroke={color} strokeWidth={2}
                    fill={`url(#fade${index})`} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Link>
        )
      })}
    </section>
  )
}

function EmptyChart() {
  return <div className="empty-chart"><ChartNoAxesColumn /> No incident data yet</div>
}

export function Breakdowns({ stats }) {
  const status = entries(stats.status)
  const priority = entries(stats.priority)
  return (
    <section className="breakdowns" aria-label="Incident breakdowns">
      <article className="panel chart-card">
        <h2>Incidents by status</h2>
        {!stats.total ? <EmptyChart /> : (
          <div className="donut-chart">
            <div className="donut" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart accessibilityLayer={false}>
                  <Pie data={status.filter(row => row.value)} dataKey="value" nameKey="name"
                    startAngle={90} endAngle={-270} innerRadius="73%" outerRadius="98%"
                    paddingAngle={1.6} cornerRadius={3} stroke="none" isAnimationActive={false} />
                </PieChart>
              </ResponsiveContainer>
              <div><strong>{stats.total.toLocaleString()}</strong>Total</div>
            </div>
            <div className="legend">
              {status.map(({ name, value, fill }) => (
                <Link key={name} to={'/incidents?status=' + encodeURIComponent(name)}>
                  <i style={{ background: fill }} />{name}<strong>{value}</strong>
                  <span>{Math.round(value / stats.total * 100)}%</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </article>
      <article className="panel chart-card">
        <h2>Incidents by priority</h2>
        {!stats.total ? <EmptyChart /> : (
          <div className="bars">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={priority} margin={{ top: 16, right: 4, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="#e8eaf1" strokeDasharray="4 4" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={tick} dy={6} interval={0} />
                <YAxis width={29} axisLine={false} tickLine={false} tick={tick} allowDecimals={false} />
                <Tooltip cursor={{ fill: '#f6f7fb' }} />
                <Bar name="Incidents" dataKey="value" maxBarSize={53} radius={[6, 6, 0, 0]} isAnimationActive={false}
                  label={{ position: 'top', fontSize: 12, fill: '#47536b', fontWeight: 600 }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </article>
    </section>
  )
}

export function Trends({ stats }) {
  return (
    <section className="breakdowns">
      <article className="panel chart-card">
        <h2>Daily reports</h2>
        <p className="muted">New incidents over the last 14 days (UTC)</p>
        <div className="bars">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={stats.daily} margin={{ top: 12, right: 22 }}>
              <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#e8eaf1" />
              <XAxis dataKey="date" tickFormatter={date => date.slice(5).replace('-', '/')}
                tick={tick} tickLine={false} minTickGap={15} axisLine={false} dy={6} />
              <YAxis width={28} allowDecimals={false} tick={tick} tickLine={false} axisLine={false} />
              <Tooltip />
              <Area dataKey="total" name="Created" stroke={colors.total} strokeWidth={2.5} type="monotone"
                fill="#eeeaff" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </article>
      <article className="panel chart-card">
        <h2>Incidents by category</h2>
        <div className="categories">
          {Object.entries(stats.category).sort((a, b) => b[1] - a[1]).map(([name, value]) => (
            <Link key={name} to={'/incidents?category=' + name}>
              {name}<progress aria-label={name} value={value} max={stats.total || 1} /><strong>{value}</strong>
            </Link>
          ))}
        </div>
      </article>
    </section>
  )
}

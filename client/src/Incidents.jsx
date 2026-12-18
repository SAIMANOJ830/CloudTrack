import { ArrowRight, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useRequest } from './api'
import { Assignee, Badge, RequestState } from './ui'

function relativeTime(date) {
  const seconds = Math.max(0, (Date.now() - Date.parse(date)) / 1000)
  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return Math.floor(seconds / 60) + ' min ago'
  if (seconds < 86400) return Math.floor(seconds / 3600) + ' hr ago'
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function Table({ items, view }) {
  return (
    <table>
      <thead><tr>
        <th>ID</th><th>Incident</th><th>Priority</th><th>Status</th><th>Assigned to</th><th>Updated</th>
        <th aria-label="Details" />
      </tr></thead>
      <tbody>
        {items.map(row => (
          <tr key={row._id} onClick={() => view(row._id)}>
            <td>INC-{row.number}</td>
            <td className="row-title">
              <button onClick={event => { event.stopPropagation(); view(row._id) }}>{row.title}</button>
              <span>{row.category}</span>
            </td>
            <td><Badge value={row.priority} /></td>
            <td><Badge value={row.status} /></td>
            <td><Assignee name={row.assignee} /></td>
            <td><time dateTime={row.updatedAt} title={new Date(row.updatedAt).toLocaleString()}>{relativeTime(row.updatedAt)}</time></td>
            <td><ChevronRight size={16} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Filters({ stats, params, update, clear }) {
  return (
    <div className="filters">
      <span><SlidersHorizontal size={16} /> Filters</span>
      {['status', 'priority', 'category'].map(key => (
        <select key={key} value={params.get(key) || ''} aria-label={'Filter by ' + key}
          onChange={event => update(key, event.target.value)}>
          <option value="">{{ status: 'All statuses', priority: 'All priorities', category: 'All categories' }[key]}</option>
          {Object.keys(stats[key]).map(option => <option key={option}>{option}</option>)}
        </select>
      ))}
      <label><input type="checkbox" checked={params.get('unassigned') === 'true'}
        onChange={event => update('unassigned', event.target.checked ? 'true' : '')} />Unassigned</label>
      <button className="text-button" onClick={clear}>Reset</button>
    </div>
  )
}

export default function Incidents({ recent, stats, revision, refresh, view }) {
  const [params, setParams] = useSearchParams()
  const query = recent ? new URLSearchParams() : new URLSearchParams(params)
  query.set('limit', recent ? 5 : 10)
  const { data, loading, error } = useRequest('/incidents?' + query, revision)

  function update(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next)
  }
  const clear = () => setParams({})
  const pages = data ? Math.ceil(data.total / data.limit) : 0

  useEffect(() => {
    if (!recent && data && !loading && data.page > Math.max(1, pages)) {
      const next = new URLSearchParams(params)
      next.set('page', Math.max(1, pages))
      setParams(next, { replace: true })
    }
  }, [recent, data, pages, params, setParams, loading])

  return (
    <section className="panel records" aria-busy={!!loading}>
      {recent ? (
        <header><h2>Recent incidents</h2>
          <Link className="text-button" to="/incidents">View all <ArrowRight size={15} /></Link>
        </header>
      ) : <Filters {...{ stats, params, update, clear }} />}
      {data?.items.length ? (
        <>
          <Table items={data.items} view={view} />
          {!recent && (
            <footer>
              <span>{(data.page - 1) * data.limit + 1}–{Math.min(data.page * data.limit, data.total)} of {data.total} incidents</span>
              <button aria-label="Previous page" className="icon-button" disabled={data.page <= 1}
                onClick={() => update('page', data.page - 1)}><ChevronLeft /></button>
              {data.page} / {pages}
              <button aria-label="Next page" className="icon-button" disabled={data.page >= pages}
                onClick={() => update('page', data.page + 1)}><ChevronRight /></button>
            </footer>
          )}
        </>
      ) : <RequestState {...{ error, loading, clear }} retry={refresh}
        filtered={!recent && params.size > 0} />}
    </section>
  )
}

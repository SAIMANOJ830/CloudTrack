import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { CalendarDays, CircleCheck, Plus, X } from 'lucide-react'
import { useRequest } from './api'
import { RequestState } from './ui'
import { Breakdowns, Summary, Trends } from './Charts'
import Incidents from './Incidents'
import IncidentDialog from './IncidentDialog'
import Shell from './Shell'

const pages = { '/': 'Dashboard', '/analytics': 'Analytics', '/incidents': 'Incidents' }

export default function App() {
  const { pathname } = useLocation()
  const [revision, setRevision] = useState(0)
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState('')
  const [today, setToday] = useState(() => new Date())
  const { data: stats, loading, error } = useRequest('/stats', revision)
  const health = useRequest('/health', revision)
  const online = health.error || error ? 'offline' : health.data ? 'online' : 'checking'
  const refresh = () => setRevision(previous => previous + 1)
  const title = pages[pathname]

  useEffect(() => { document.title = (title || 'Dashboard') + ' · CloudTrack' }, [title])
  useEffect(() => {
    const timer = setInterval(() => setToday(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(timer)
  }, [notice])

  function done(message) {
    setDialog(null)
    setNotice(message)
    refresh()
  }

  if (!title) return <Navigate to="/" replace />
  return (
    <Shell stats={stats} online={online} refreshing={loading || health.loading} refresh={refresh}>
      <div className="heading">
        <div>
          <h1>{title}</h1>
          <div className="date">
            <CalendarDays size={15} />
            {today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
        </div>
        <button className="primary" onClick={() => setDialog({})} disabled={!stats}>
          <Plus size={18} />New incident
        </button>
      </div>
      {!stats ? <RequestState {...{ loading, error }} retry={refresh} /> : (
        <>
          {pathname !== '/incidents' && <><Summary stats={stats} /><Breakdowns stats={stats} /></>}
          {pathname === '/analytics' ? <Trends stats={stats} /> : (
            <Incidents recent={pathname === '/'} {...{ stats, revision, refresh }} view={id => setDialog({ id })} />
          )}
          {dialog && <IncidentDialog id={dialog.id} stats={stats} close={() => setDialog(null)} done={done} />}
        </>
      )}
      {notice && (
        <div className="toast" role="status">
          <CircleCheck size={18} />{notice}
          <button aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={16} /></button>
        </div>
      )}
    </Shell>
  )
}

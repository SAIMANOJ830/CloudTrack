import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ChartColumn, CircleDot, CircleHelp, LayoutDashboard, ListChecks, Menu,
  PanelLeft, RefreshCw, Search, TriangleAlert, UserRoundMinus, X,
} from 'lucide-react'
import { Modal } from './ui'

function GlobalSearch() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const current = params.get('search') || ''
  const [value, setValue] = useState(current)
  const input = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => {
    function focusSearch(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        input.current.focus()
        input.current.select()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  const source = pathname + ':' + current
  const [previous, setPrevious] = useState(source)
  if (source !== previous) {
    setPrevious(source)
    if (value.trim() !== current) setValue(current)
  }
  useEffect(() => {
    if (pathname !== '/incidents' || value.trim() === current) return
    const timer = setTimeout(() => {
      setParams(searchParams(params, value), { replace: true })
    }, 300)
    return () => clearTimeout(timer)
  }, [value, current, pathname, params, setParams])
  // A submitted search from any page opens the full, filtered queue.
  return (
    <form role="search" className="global-search" onSubmit={event => {
      event.preventDefault()
      if (pathname === '/incidents') setParams(searchParams(params, value))
      else navigate('/incidents?' + searchParams('', value))
    }}>
      <Search size={18} />
      <input ref={input} name="search" aria-label="Search incidents" placeholder="Search incidents..."
        value={value} maxLength={120} onChange={event => setValue(event.target.value)} />
      {value ? <button type="button" aria-label="Clear search" className="icon-button" onClick={() => {
        setValue('')
        if (current) {
          setParams(searchParams(params, ''))
        }
        input.current.focus()
      }}><X size={16} /></button> : <kbd>Ctrl K</kbd>}
    </form>
  )
}

function searchParams(params, value) {
  const next = new URLSearchParams(params)
  if (value.trim()) next.set('search', value.trim())
  else next.delete('search')
  next.delete('page')
  return next
}

function Navigation({ stats, close, showHelp }) {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const quickViews = [
    ['/incidents?priority=Critical', TriangleAlert, 'Critical', stats?.priority.Critical, 'red'],
    ['/incidents?status=Open', CircleDot, 'Open', stats?.status.Open, 'blue'],
    ['/incidents?unassigned=true', UserRoundMinus, 'Unassigned', stats?.unassigned, 'gray'],
  ]
  const quick = pathname === '/incidents' && quickViews.find(([url]) => {
    const [key, value] = url.split('?')[1].split('=')
    return params.get(key) === value
  })
  function item([url, Icon, label, count, color]) {
    const active = quick ? quick[0] === url : pathname === url
    return (
      <Link key={url} to={url} aria-current={active ? 'page' : undefined} onClick={close}>
        <Icon size={19} className={color} />{label}
        {count != null && <span className="count">{count}</span>}
      </Link>
    )
  }
  return (
    <>
      <div className="brand">
        <Link to="/" onClick={close}><img src="/favicon.svg" alt="" width="38" />CloudTrack</Link>
        <button className="icon-button mobile" aria-label="Close navigation" onClick={close}><X /></button>
      </div>
      <nav aria-label="Main">
        <h2>Workspace</h2>
        {[
          ['/', LayoutDashboard, 'Dashboard'],
          ['/incidents', ListChecks, 'Incidents', stats?.total],
          ['/analytics', ChartColumn, 'Analytics'],
        ].map(item)}
        <h2>Quick views</h2>
        {quickViews.map(item)}
      </nav>
      <div className="sidebar-bottom">
        <button onClick={() => { close(); showHelp() }}><CircleHelp size={19} />Help & shortcuts</button>
        <div className="team">
          <span className="avatar">IT</span>
          <div><strong>IT Operations</strong><small>Team workspace</small></div>
        </div>
      </div>
    </>
  )
}

export default function Shell({ children, stats, online, refreshing, refresh }) {
  const [help, setHelp] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const drawer = useRef(null)
  const nav = <Navigation stats={stats} close={() => drawer.current.close()} showHelp={() => setHelp(true)} />
  return (
    <div className={collapsed ? 'shell collapsed' : 'shell'}>
      <aside className="sidebar">{nav}</aside>
      <dialog className="drawer" ref={drawer} aria-label="Navigation"
        onClick={event => { if (event.target === drawer.current) drawer.current.close() }}>
        <div className="sidebar">{nav}</div>
      </dialog>
      <div className="workspace">
        <header className="topbar">
          <button className="icon-button mobile" aria-label="Open navigation" onClick={() => drawer.current.showModal()}><Menu /></button>
          <button className="icon-button desktop" aria-label="Toggle sidebar" aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}><PanelLeft size={19} /></button>
          <span className="divider desktop" />
          <GlobalSearch />
          <span className={`connection ${online}`}><i />System {online}</span>
          <span className="divider" />
          <button className="icon-button" aria-label="Refresh data" title="Refresh data" disabled={refreshing}
            onClick={refresh}><RefreshCw className={refreshing ? 'spin' : ''} size={17} /></button>
        </header>
        <main>{children}</main>
      </div>
      {help && <Modal title="Help & shortcuts" close={() => setHelp(false)} small>
        <div className="help">
          <p>Choose <strong>New incident</strong> to report an issue. Select a title to view, edit, resolve or delete an incident.</p>
          <p>Search by reference, title, description, category or assignee. Combine filters on the Incidents page.</p>
          <p><kbd>Ctrl</kbd> or <kbd>⌘</kbd> + <kbd>K</kbd> focuses search. <kbd>Esc</kbd> closes a dialog.</p>
          <p>Use the refresh button to load the latest changes from your team.</p>
        </div>
      </Modal>}
    </div>
  )
}

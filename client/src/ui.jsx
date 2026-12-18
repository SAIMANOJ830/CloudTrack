import { useEffect, useRef } from 'react'
import { CircleAlert, Inbox, LoaderCircle, X } from 'lucide-react'

export function RequestState({ error, retry, filtered, clear, loading }) {
  if (loading) return <div className="state" role="status"><LoaderCircle className="spin" /> Loading incidents…</div>
  if (error) return (
    <div className="state" role="alert">
      <CircleAlert />{error}<button className="secondary" onClick={retry}>Try again</button>
    </div>
  )
  return (
    <div className="state">
      <Inbox size={30} />
      <strong>{filtered ? 'No matching incidents' : 'No incidents yet'}</strong>
      {filtered ? <button className="text-button" onClick={clear}>Clear all filters</button>
        : <span>Use New incident to report your first issue.</span>}
    </div>
  )
}

export function Modal({ title, close, children, busy = false, small = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className={small ? 'small' : ''} aria-labelledby="dialog-title"
      onCancel={event => { event.preventDefault(); if (!busy) close() }}
      onClick={event => { if (event.target === ref.current && !busy) close() }}>
      <div className="dialog-content">
        <header>
          <h2 id="dialog-title">{title}</h2>
          <button className="icon-button" aria-label="Close" onClick={close} disabled={busy}><X /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export function Badge({ value }) {
  return <span className={`badge ${value.toLowerCase().replace(' ', '-')}`}>{value}</span>
}

export function Assignee({ name }) {
  if (!name) return <span className="muted">Unassigned</span>
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  return (
    <span className="person">
      <span aria-hidden="true" className={`avatar color-${name.charCodeAt(0) % 5}`}>{initials}</span>
      <span>{name}</span>
    </span>
  )
}

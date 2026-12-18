import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { api, errorMessage, useRequest } from './api'
import { Assignee, Badge, Modal, RequestState } from './ui'

function Details({ incident, setMode }) {
  return (
    <>
      <section className="details">
        <h3>{incident.title}</h3>
        <p>{incident.description}</p>
        <dl>
          <div><dt>Priority</dt><dd><Badge value={incident.priority} /></dd></div>
          <div><dt>Status</dt><dd><Badge value={incident.status} /></dd></div>
          <div><dt>Category</dt><dd>{incident.category}</dd></div>
          <div><dt>Assigned to</dt><dd><Assignee name={incident.assignee} /></dd></div>
          <div><dt>Created</dt><dd>{new Date(incident.createdAt).toLocaleString()}</dd></div>
          <div><dt>Last updated</dt><dd>{new Date(incident.updatedAt).toLocaleString()}</dd></div>
        </dl>
      </section>
      <footer>
        <button className="text-button danger" onClick={() => setMode('delete')}><Trash2 /> Delete</button>
        <button className="primary" onClick={() => setMode('edit')}><Pencil /> Edit incident</button>
      </footer>
    </>
  )
}

function IncidentForm({ incident, stats, cancel, save, busy, error }) {
  const [invalid, setInvalid] = useState('')
  function submit(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    for (const key of ['title', 'description']) {
      if (!fields[key].trim()) {
        setInvalid(`Enter a ${key}.`)
        event.currentTarget.elements[key].focus()
        return
      }
    }
    setInvalid('')
    // Avoid overwriting unrelated fields edited by a teammate since this form opened.
    const changed = Object.entries(fields).filter(([key, value]) => value.trim() !== incident?.[key])
    if (!changed.length) return cancel()
    save(Object.fromEntries(changed))
  }

  return (
    <form onSubmit={submit} className="incident-form">
      <fieldset disabled={busy}>
        <label className="wide">Title
          <input name="title" defaultValue={incident?.title} required maxLength={120}
            placeholder="Briefly summarize the issue" />
        </label>
        <label className="wide">Description
          <textarea name="description" defaultValue={incident?.description} rows={4} required maxLength={4000}
            placeholder="What happened? Include affected services and impact." />
        </label>
        {['category', 'priority', 'status'].map(key => (
          <label key={key}>{key[0].toUpperCase() + key.slice(1)}
            <select name={key} required
              defaultValue={incident?.[key] ?? { category: '', priority: 'Medium', status: 'Open' }[key]}>
              {key === 'category' && <option value="" disabled>Select category</option>}
              {Object.keys(stats[key]).map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
        ))}
        <label>Assigned to
          <input name="assignee" defaultValue={incident?.assignee} placeholder="Unassigned" maxLength={80} />
        </label>
      </fieldset>
      {(invalid || error) && <p className="form-error" role="alert">{invalid || error}</p>}
      <footer>
        <button className="secondary" type="button" disabled={busy} onClick={cancel}>Cancel</button>
        <button className="primary" disabled={busy} type="submit">
          {busy ? 'Saving…' : incident ? 'Save changes' : 'Create incident'}
        </button>
      </footer>
    </form>
  )
}

export default function IncidentDialog({ id, stats, close, done }) {
  const [mode, setMode] = useState(id ? 'view' : 'create')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const path = id ? '/incidents/' + id : null
  const request = useRequest(path, revision)
  const incident = request.data

  async function save(fields) {
    setBusy(true)
    setError('')
    try {
      if (mode === 'delete') await api.delete(path)
      else if (id) await api.patch(path, fields)
      else await api.post('/incidents', fields)
      done({ create: 'Incident created', edit: 'Incident updated', delete: 'Incident deleted' }[mode])
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }
  function cancel() {
    setError('')
    if (id) setMode('view')
    else close()
  }

  const titles = {
    view: incident ? 'INC-' + incident.number : 'Incident details', create: 'New incident',
    edit: 'Edit incident', delete: 'Delete incident?',
  }
  return (
    <Modal key={mode} title={titles[mode]} close={close} busy={busy} small={mode === 'delete'}>
      {mode === 'view' && (incident ? <Details {...{ incident, setMode }} />
        : <RequestState {...request} retry={() => setRevision(revision + 1)} />)}
      {(mode === 'create' || mode === 'edit') && (
        <IncidentForm {...{ incident, stats, cancel, save, busy, error }} />
      )}
      {mode === 'delete' && (
        <>
          <p className="confirm">This will permanently delete <strong>INC-{incident.number} · {incident.title}</strong>. This action cannot be undone.</p>
          {error && <p role="alert" className="form-error">{error}</p>}
          <footer>
            <button className="secondary" onClick={cancel} disabled={busy}>Cancel</button>
            <button className="primary destructive" onClick={() => save()} disabled={busy}>
              {busy ? 'Deleting…' : 'Delete incident'}
            </button>
          </footer>
        </>
      )}
    </Modal>
  )
}

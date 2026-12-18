import axios from 'axios'
import { useEffect, useState } from 'react'

export const api = axios.create({ baseURL: '/api', timeout: 12000 })

export function errorMessage(error) {
  return error.response?.data?.message || 'Could not reach CloudTrack. Check your connection and try again.'
}

// Ignore responses from old search terms, navigations and closed dialogs.
export function useRequest(path, revision = 0) {
  const [state, setState] = useState({})
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const { signal } = controller
    api.get(path, { signal }).then(({ data }) => {
      if (!signal.aborted) setState({ path, revision, data })
    }).catch(error => {
      if (!signal.aborted) setState({ path, revision, error: errorMessage(error) })
    })
    return () => controller.abort()
  }, [path, revision])
  if (!path) return {}
  if (path !== state.path) return { loading: true }
  if (revision !== state.revision) return { data: state.data, loading: true }
  return state
}

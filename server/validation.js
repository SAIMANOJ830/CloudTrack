const { HttpError } = require('./middleware/errors')
const { categories, priorities, statuses } = require('./models/Incident')

const choices = { status: statuses, priority: priorities, category: categories }
const limits = { title: 120, description: 4000, assignee: 80 }

function check(condition, message) {
  if (!condition) throw new HttpError(400, message)
}

function validateFields(body, partial = false) {
  check(body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length,
    'Provide incident fields as a JSON object.')
  const fields = {}
  for (const [key, raw] of Object.entries(body)) {
    check(Object.hasOwn(choices, key) || Object.hasOwn(limits, key), 'Unknown incident field.')
    check(typeof raw === 'string', `${key} must be text.`)
    const value = raw.trim()
    check(key === 'assignee' || value, `${key} is required.`)
    if (choices[key]) check(choices[key].includes(value), `Invalid ${key}.`)
    else check(value.length <= limits[key], `${key} must be at most ${limits[key]} characters.`)
    fields[key] = value
  }
  if (!partial) {
    for (const key of ['title', 'description', 'category']) check(fields[key], `${key} is required.`)
  }
  return fields
}

function parseList(query) {
  const filter = {}
  for (const [key, value] of Object.entries(query)) {
    check(typeof value === 'string', 'Supply each filter once.')
    if (Object.hasOwn(choices, key)) {
      check(choices[key].includes(value), `Invalid ${key}.`)
      filter[key] = value
    } else if (key === 'unassigned') {
      check(['true', 'false'].includes(value), 'Invalid assignment filter.')
      if (value === 'true') filter.assignee = ''
    } else if (key === 'search') {
      check(value.length <= 120, 'Search must be at most 120 characters.')
      check(!value.includes('\0'), 'Search cannot contain a null character.')
      const term = value.trim()
      if (!term) continue
      const literal = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      filter.$or = ['title', 'description', 'assignee', 'category'].map(field =>
        ({ [field]: { $regex: literal, $options: 'i' } }))
      const id = /^(?:INC-)?(\d{1,12})$/i.exec(term)
      if (id) filter.$or.push({ number: Number(id[1]) })
    } else {
      check(key === 'page' || key === 'limit', 'Unknown query parameter.')
      check(/^[1-9]\d{0,5}$/.test(value), `Invalid ${key}.`)
    }
  }
  const page = Number(query.page || 1)
  const limit = Number(query.limit || 10)
  check(limit <= 100, 'Limit cannot exceed 100.')
  return { filter, page, limit }
}

module.exports = { validateFields, parseList }

const { test } = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { once } = require('node:events')
const mongoose = require('mongoose')
const connectDatabase = require('../config/database')
const app = require('../app')
const { validateFields, parseList } = require('../validation')

const sample = { title: '  VPN [west]  ', category: 'Network', description: 'Timeout' }

test('write validation trims input, enforces types, limits and immutable fields', () => {
  assert.equal(validateFields(sample).title, 'VPN [west]')
  for (const bad of [null, [], {}, { status: 'Closed' }, { assignee: null }, { title: ' ' },
    { title: 'a'.repeat(121) }, { $set: sample }, { createdAt: 'x' }, { priority: {} }]) {
    assert.throws(() => validateFields(bad, true), { status: 400 })
  }
})

test('list validation bounds pagination, rejects duplicate and unsupported filters', () => {
  for (const bad of [{ limit: '101' }, { page: '-1' }, { status: ['Open', 'Resolved'] },
    { priority: 'P0' }, { field: 'x' }, { unassigned: 'maybe' }]) {
    assert.throws(() => parseList(bad), { status: 400 })
  }
})

const uri = process.env.TEST_MONGODB_URI
test('HTTP against a fresh, isolated MongoDB database', { skip: !uri }, async t => {
  const dbName = 'cloudtrack_test_' + randomUUID().replaceAll('-', '')
  await connectDatabase(uri, { dbName })
  const server = app.listen(0, '127.0.0.1')
  t.after(async () => {
    server.close()
    try {
      if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase()
    } finally {
      await mongoose.disconnect()
    }
  })
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port + '/api'
  async function request(method, path, code, data) {
    const response = await fetch(base + path, {
      method, headers: { 'Content-Type': 'application/json' },
      body: typeof data === 'string' ? data : JSON.stringify(data),
    })
    assert.equal(response.status, code, method + ' ' + path)
    if (code !== 204) return response.json()
  }
  const get = path => request('GET', path, 200)
  const post = data => request('POST', '/incidents', 201, data)

  await t.test('health and empty statistics', async () => {
    assert.equal((await get('/health')).database, 'connected')
    const stats = await get('/stats')
    assert.equal(stats.total, 0)
    assert.deepEqual(stats.status, { Open: 0, 'In Progress': 0, Resolved: 0 })
  })
  await t.test('invalid IDs, missing records, malformed bodies and filters', async () => {
    for (const method of ['GET', 'PATCH', 'DELETE']) {
      await request(method, '/incidents/bad', 400, method === 'PATCH' ? sample : undefined)
      await request(method, '/incidents/' + new mongoose.Types.ObjectId(), 404,
        method === 'PATCH' ? sample : undefined)
    }
    for (const bad of ['{', {}, { ...sample, title: '' }, { ...sample, category: 'X' },
      { ...sample, priority: 'Urgent' }, { ...sample, number: 88 }]) {
      assert.ok((await request('POST', '/incidents', 400, bad)).message)
    }
    await request('GET', '/incidents?status=Invalid', 400)
    await request('GET', '/incidents?limit=0', 400)
    await request('POST', '/incidents', 413, { ...sample, description: 'x'.repeat(33000) })
  })
  await t.test('rejects null characters before searching MongoDB', async () => {
    const error = await request('GET', '/incidents?search=%00test', 400)
    assert.equal(error.message, 'Search cannot contain a null character.')
  })

  const created = await post(sample)
  const path = '/incidents/' + created._id
  await t.test('create, defaults, detail and persistence after disconnect', async () => {
    assert.equal(created.title, 'VPN [west]')
    assert.equal(created.status, 'Open')
    assert.equal(created.priority, 'Medium')
    assert.ok(Date.parse(created.createdAt))
    await mongoose.disconnect()
    const health = await request('GET', '/health', 503)
    assert.equal(health.database, 'disconnected')
    await connectDatabase(uri, { dbName })
    assert.equal((await get('/health')).database, 'connected')
    assert.deepEqual(await get(path), created)
  })
  await t.test('partial updates validate and preserve omitted fields', async () => {
    await request('PATCH', path, 400, { status: 'Invalid' })
    await request('PATCH', path, 400, {})
    const updated = await request('PATCH', path, 200,
      { status: 'In Progress', priority: 'Critical', assignee: 'Taylor' })
    assert.equal(updated.description, sample.description)
    assert.equal(updated.createdAt, created.createdAt)
    assert.ok(updated.updatedAt > created.updatedAt)
    assert.deepEqual(await get(path), updated)
  })
  const others = await Promise.all([
    post({ ...sample, title: 'Printer', category: 'Hardware', status: 'Resolved' }),
    post({ ...sample, title: 'Wi-Fi outage', priority: 'High' }),
  ])
  await t.test('concurrent references, pagination, literal search and compound filters', async () => {
    assert.equal(new Set([created, ...others].map(row => row.number)).size, 3)
    for (const query of ['search=%5Bwest%5D', 'search=tAYLor', 'search=INC-' + created.number,
      'category=Network&priority=Critical&status=In%20Progress&search=vpn']) {
      const result = await get('/incidents?' + query)
      assert.equal(result.total, 1)
      assert.equal(result.items[0]._id, created._id)
    }
    assert.equal((await get('/incidents?search=.*')).total, 0)
    assert.equal((await get('/incidents?unassigned=true')).total, 2)
    const page = await get('/incidents?page=2&limit=2')
    assert.equal(page.total, 3)
    assert.equal(page.items.length, 1)
  })
  await t.test('accurate totals and daily buckets', async () => {
    const stats = await get('/stats')
    assert.equal(stats.total, 3)
    assert.equal(stats.unassigned, 2)
    assert.deepEqual(stats.status, { Open: 1, 'In Progress': 1, Resolved: 1 })
    assert.deepEqual(stats.priority, { Low: 0, Medium: 1, High: 1, Critical: 1 })
    assert.equal(stats.category.Network, 2)
    assert.equal(stats.daily.length, 14)
    assert.equal(stats.daily.reduce((sum, day) => sum + day.total, 0), 3)
  })
  await t.test('delete and verify counts and absence', async () => {
    await request('DELETE', path, 204)
    await request('GET', path, 404)
    assert.equal((await get('/stats')).total, 2)
    assert.equal((await get('/stats')).priority.Critical, 0)
  })
})

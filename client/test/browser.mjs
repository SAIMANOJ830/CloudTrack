import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import app from '../../server/app.js'
import connectDatabase from '../../server/config/database.js'

test('CloudTrack production UI with Express and MongoDB', async t => {
  const uri = process.env.TEST_MONGODB_URI
  assert.ok(uri, 'Set TEST_MONGODB_URI to a disposable MongoDB instance.')
  const dbName = 'cloudtrack_ui_' + randomUUID().replaceAll('-', '')
  const db = await connectDatabase(uri, { dbName })
  let ui, browser
  const api = app.listen(0, '127.0.0.1')
  t.after(async () => {
    await browser?.close()
    await ui?.close()
    api.close()
    try {
      if (db.name === dbName) await db.dropDatabase()
    } finally {
      await db.close()
    }
  })
  await once(api, 'listening')
  ui = await preview({
    configFile: false,
    preview: {
      host: '127.0.0.1', port: 0,
      proxy: { '/api': 'http://127.0.0.1:' + api.address().port },
    },
  })
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(6000)
  const button = name => page.getByRole('button', { name, exact: true })
  const visible = text => page.getByText(text, { exact: true }).first().waitFor()
  const heading = name => page.getByRole('heading', { name, exact: true }).waitFor()
  const title = 'VPN timeout in finance'
  const url = 'http://127.0.0.1:' + ui.httpServer.address().port

  await t.test('failed request, retry, zero counts and empty queue', async () => {
    await page.route('**/api/stats', route => route.abort(), { times: 1 })
    await page.goto(url)
    await button('Try again').click()
    await visible('No incidents yet')
    assert.equal(await page.locator('.metric strong').first().innerText(), '0')
  })
  await t.test('required fields, whitespace validation and successful create', async () => {
    await button('New incident').click()
    await button('Create incident').click()
    assert.ok(await page.locator('[name=title]:invalid').count())
    await page.getByLabel('Title').fill('   ')
    await page.getByLabel('Description').fill('Connections drop after login.')
    await page.getByLabel('Category').selectOption('Network')
    await page.getByLabel('Priority').selectOption('Critical')
    await button('Create incident').click()
    await visible('Enter a title.')
    await page.getByLabel('Title').fill(title)
    await button('Create incident').click()
    await visible('Incident created')
    await button(title).waitFor()
    assert.deepEqual(await page.locator('.metric strong').allTextContents(), ['1', '1', '0', '0'])
  })
  await t.test('assign an open incident, retry a failed save and verify it in MongoDB', async () => {
    await page.getByRole('link', { name: /^Unassigned/ }).click()
    await heading('Incidents')
    await button(title).click()
    await button('Edit incident').click()
    await page.getByLabel('Assigned to').fill('Jules')
    await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('In Progress')
    await page.route('**/api/incidents/*', route => route.abort(), { times: 1 })
    await button('Save changes').click()
    await page.getByRole('alert').waitFor()
    assert.equal(await page.getByLabel('Assigned to').inputValue(), 'Jules')
    const collection = db.collection('incidents')
    assert.equal((await collection.findOne({ title })).status, 'Open')
    await button('Save changes').click()
    await visible('No matching incidents')
    const saved = await collection.findOne({ title })
    assert.equal(saved.assignee, 'Jules')
    assert.equal(saved.status, 'In Progress')
    await page.getByRole('link', { name: 'Dashboard' }).click()
    await button(title).waitFor()
    assert.deepEqual(await page.locator('.metric strong').allTextContents(), ['1', '0', '1', '0'])
  })
  await t.test('edit, resolve and reload', async () => {
    await button(title).click()
    await visible('Connections drop after login.')
    await button('Edit incident').click()
    await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Resolved')
    await button('Save changes').click()
    await visible('Incident updated')
    await page.reload()
    await button(title).waitFor()
    assert.deepEqual(await page.locator('.metric strong').allTextContents(), ['1', '0', '0', '1'])
    assert.equal(await page.locator('tbody .resolved').count(), 1)
  })
  await t.test('keyboard search, combined filters and empty results', async () => {
    await page.keyboard.press('Control+k')
    await page.keyboard.type('finance')
    await page.keyboard.press('Enter')
    await heading('Incidents')
    await page.getByLabel('Filter by priority').selectOption('Critical')
    await page.getByLabel('Filter by category').selectOption('Network')
    await page.getByLabel('Filter by status').selectOption('Open')
    await visible('No matching incidents')
    await page.getByLabel('Filter by status').selectOption('Resolved')
    await button(title).waitFor()
    await page.getByLabel('Search incidents').fill('No such issue')
    await visible('No matching incidents')
    await button('Clear all filters').click()
    await button(title).waitFor()
    assert.equal(await page.getByLabel('Search incidents').inputValue(), '')
  })
  await t.test('mobile navigation, charts, cancel delete and confirm delete', async () => {
    await page.setViewportSize({ width: 375, height: 812 })
    await button('Open navigation').click()
    await page.getByRole('link', { name: 'Analytics' }).click()
    await heading('Daily reports')
    await page.locator('.bars svg').first().waitFor()
    assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true)
    await page.getByRole('link', { name: /Network/ }).click()
    await button(title).click()
    await button('Delete').click()
    await button('Cancel').click()
    await visible('Connections drop after login.')
    await button('Delete').click()
    await button('Delete incident').click()
    await visible('Incident deleted')
    await visible('No matching incidents')
    await button('Clear all filters').click()
    await visible('No incidents yet')
    assert.deepEqual(errors, [])
  })
})

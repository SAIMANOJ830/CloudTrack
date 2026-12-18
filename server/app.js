const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')
const incidents = require('./routes/incidents')
const stats = require('./controllers/stats')
const { HttpError, errorHandler } = require('./middleware/errors')

const app = express()
app.disable('x-powered-by')
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '32kb' }))
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})
app.get('/api/health', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) throw new Error()
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 3000 })
    res.json({ status: 'ok', database: 'connected' })
  } catch {
    res.status(503).json({ status: 'unavailable', database: 'disconnected' })
  }
})
app.use('/api/incidents', incidents)
app.get('/api/stats', stats)
app.use((req, res, next) => next(new HttpError(404, 'Route not found.')))
app.use(errorHandler)

module.exports = app

const path = require('node:path')
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true })
const mongoose = require('mongoose')
const connectDatabase = require('./config/database')
const app = require('./app')

async function start() {
  const port = Number(process.env.PORT || 5000)
  if (!process.env.MONGODB_URI) {
    console.error('Set MONGODB_URI in server/.env before starting CloudTrack.')
    process.exitCode = 1
    return
  }
  await connectDatabase(process.env.MONGODB_URI)
  const server = app.listen(port, '127.0.0.1', () => console.log(`CloudTrack API listening on port ${port}`))
  server.on('error', async () => {
    console.error('Could not start HTTP server. Check PORT and whether it is available.')
    await mongoose.disconnect()
    process.exitCode = 1
  })
  function shutdown() {
    server.close(() => mongoose.disconnect())
  }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
}

start().catch(async () => {
  // Driver errors can include the connection string.
  console.error('Startup failed. Check MONGODB_URI, database access, network and PORT.')
  await mongoose.disconnect()
  process.exitCode = 1
})

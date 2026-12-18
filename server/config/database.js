const mongoose = require('mongoose')

async function connectDatabase(uri, options = {}) {
  if (!uri) throw new Error('Missing MONGODB_URI')
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000, ...options })
    await mongoose.connection.db.command({ ping: 1 })
    return mongoose.connection
  } catch {
    await mongoose.disconnect()
    throw new Error('Failed to connect to MongoDB. Check the URI and network access.')
  }
}

module.exports = connectDatabase

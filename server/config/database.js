const mongoose = require('mongoose')

async function connectDatabase(uri, options = {}) {
  if (!uri) throw new Error('Missing MONGODB_URI')
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000, ...options })
  await mongoose.connection.db.command({ ping: 1 })
}

module.exports = connectDatabase

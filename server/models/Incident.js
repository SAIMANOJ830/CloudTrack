const mongoose = require('mongoose')

const statuses = ['Open', 'In Progress', 'Resolved']
const priorities = ['Low', 'Medium', 'High', 'Critical']
const categories = ['Network', 'Hardware', 'Software', 'Security', 'Database', 'Cloud', 'Access', 'Other']

const schema = new mongoose.Schema({
  number: { type: Number, required: true, unique: true, immutable: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 4000 },
  category: { type: String, required: true, enum: categories },
  priority: { type: String, enum: priorities, default: 'Medium', required: true },
  status: { type: String, enum: statuses, default: 'Open', required: true },
  assignee: { type: String, trim: true, maxlength: 80, default: '' },
}, { timestamps: true, versionKey: false })

schema.index({ updatedAt: -1, _id: -1 })

// Allocate human-readable references atomically, independently of deletions.
const Counter = mongoose.model('Counter', new mongoose.Schema({ _id: String, value: Number }))
schema.statics.nextNumber = async function () {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'incidents' }, { $inc: { value: 1 } }, { upsert: true, returnDocument: 'after' }
  )
  return 1000 + counter.value
}

module.exports = { Incident: mongoose.model('Incident', schema), statuses, priorities, categories }

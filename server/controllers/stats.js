const { Incident, priorities, statuses, categories } = require('../models/Incident')

const DAY = 86400000
const groupBy = field => [{ $group: { _id: '$' + field, count: { $sum: 1 } } }]
const counts = (labels, rows) => Object.fromEntries(
  labels.map(label => [label, rows.find(row => row._id === label)?.count ?? 0])
)

module.exports = async function stats(req, res) {
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const start = new Date(today.getTime() - 13 * DAY)
  const [result] = await Incident.aggregate([{
    $facet: {
      status: groupBy('status'),
      priority: groupBy('priority'),
      category: groupBy('category'),
      unassigned: [{ $match: { assignee: '' } }, { $count: 'count' }],
      daily: [
        { $match: { createdAt: { $gte: start } } },
        { $group: {
          _id: { date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, status: '$status' },
          count: { $sum: 1 },
        } },
      ],
    },
  }])

  // Each bucket is a creation date, grouped by current status, not historical transitions.
  const daily = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(start.getTime() + i * DAY).toISOString().slice(0, 10)
    const rows = result.daily.filter(row => row._id.date === date)
      .map(row => ({ _id: row._id.status, count: row.count }))
    return { date, ...counts(statuses, rows), total: rows.reduce((n, row) => n + row.count, 0) }
  })
  res.json({
    total: result.status.reduce((n, row) => n + row.count, 0),
    unassigned: result.unassigned[0]?.count ?? 0,
    status: counts(statuses, result.status),
    priority: counts(priorities, result.priority),
    category: counts(categories, result.category),
    daily,
  })
}

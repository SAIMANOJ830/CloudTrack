const { Incident } = require('../models/Incident')
const { validateFields, parseList } = require('../validation')
const { HttpError } = require('../middleware/errors')

function requireIncident(incident) {
  if (!incident) throw new HttpError(404, 'Incident not found.')
  return incident
}

exports.list = async (req, res) => {
  const { filter, page, limit } = parseList(req.query)
  const [items, total] = await Promise.all([
    Incident.find(filter).sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Incident.countDocuments(filter),
  ])
  res.json({ items, total, page, limit })
}

exports.get = async (req, res) => {
  res.json(requireIncident(await Incident.findById(req.params.id).lean()))
}

exports.create = async (req, res) => {
  const fields = validateFields(req.body)
  const incident = await Incident.create({ ...fields, number: await Incident.nextNumber() })
  res.location(`/api/incidents/${incident.id}`).status(201).json(incident)
}

exports.update = async (req, res) => {
  const fields = validateFields(req.body, true)
  const incident = await Incident.findByIdAndUpdate(req.params.id, { $set: fields }, {
    returnDocument: 'after', runValidators: true,
  })
  res.json(requireIncident(incident))
}

exports.remove = async (req, res) => {
  requireIncident(await Incident.findByIdAndDelete(req.params.id))
  res.sendStatus(204)
}

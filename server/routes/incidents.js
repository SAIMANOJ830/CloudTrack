const router = require('express').Router()
const { isObjectIdOrHexString } = require('mongoose')
const incidents = require('../controllers/incidents')
const { HttpError } = require('../middleware/errors')

router.param('id', (req, res, next, id) => {
  if (!isObjectIdOrHexString(id)) throw new HttpError(400, 'Invalid incident ID.')
  next()
})
router.route('/').get(incidents.list).post(incidents.create)
router.route('/:id').get(incidents.get).patch(incidents.update).delete(incidents.remove)

module.exports = router

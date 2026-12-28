const express = require('express');
const router = express.Router();
const BookingApiController = require('../../controllers/api/booking.controller');

router.get('/', BookingApiController.index);
router.get('/:id', BookingApiController.show);
router.post('/', BookingApiController.create);
router.put('/:id', BookingApiController.update);
router.delete('/:id', BookingApiController.remove);

module.exports = router;
const express = require('express');
const router = express.Router();
const PaketApiController = require('../../controllers/api/paket.controller');

router.get('/', PaketApiController.getAll);
router.get('/:id', PaketApiController.getById);
router.post('/', PaketApiController.create);
router.put('/:id', PaketApiController.update);
router.delete('/:id', PaketApiController.remove);

module.exports = router;
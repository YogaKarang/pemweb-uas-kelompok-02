const express = require('express');
const router = express.Router();
const apiTransaksiController = require('../../controllers/api/transaksi.controller');

router.get('/', apiTransaksiController.index);
router.get('/qris', apiTransaksiController.getByQris);
router.get('/:id', apiTransaksiController.show);
router.post('/', apiTransaksiController.store);
router.put('/:id', apiTransaksiController.update);
router.delete('/:id', apiTransaksiController.destroy);

module.exports = router;
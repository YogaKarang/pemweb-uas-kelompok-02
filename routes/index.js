const express = require('express');
const router = express.Router();
const HomeController = require('../controllers/home.controller');

router.get('/', HomeController.index);

router.use('/member', require('./member.routes'));
router.use('/api/member', require('./api/member.routes'));
router.use('/paket', require('./paket.routes'));
router.use('/api/paket', require('./api/paket.routes'));
router.use('/transaksi', require('./transaksi.routes'));
router.use('/api/transaksi', require('./api/transaksi.routes'));
router.use('/booking', require('./booking.routes'));
router.use('/api/booking', require('./api/booking.routes'));

module.exports = router;
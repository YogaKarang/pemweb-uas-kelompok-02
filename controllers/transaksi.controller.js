const TransaksiModel = require('../models/transaksi.model');
const MemberModel = require('../models/member.model');
const PaketModel = require('../models/paket.model');

exports.index = async (req, res, next) => {
  try {
    const [transaksis, members, pakets] = await Promise.all([
      TransaksiModel.getAll(),
      MemberModel.getAll(),
      PaketModel.getAll(),
    ]);

    res.render('pages/transaksi-list', {
      pageTitle: 'Transaksi Gym',
      transaksis: transaksis || [],
      members: members || [],
      pakets: pakets || [],
    });
  } catch (err) {
    next(err);
  }
};

exports.getByQris = async (req, res, next) => {
  try {
    const [rows, members, pakets] = await Promise.all([
      typeof TransaksiModel.getByMetodeBayar === 'function'
        ? TransaksiModel.getByMetodeBayar('QRIS')
        : TransaksiModel.getAll(),
      MemberModel.getAll(),
      PaketModel.getAll(),
    ]);

    const transaksis = (rows || []).filter(
      (item) => String(item.metode_bayar || '').toUpperCase() === 'QRIS'
    );

    res.render('pages/transaksi-list', {
      pageTitle: 'Transaksi QRIS',
      transaksis,
      members: members || [],
      pakets: pakets || [],
    });
  } catch (err) {
    next(err);
  }
};

exports.formTambah = async (req, res, next) => {
  try {
    const [members, pakets] = await Promise.all([
      MemberModel.getAll(),
      PaketModel.getAll(),
    ]);

    const transaksi = {
      id_member: '',
      id_paket: '',
      tanggal_transaksi: new Date().toISOString().split('T')[0],
      metode_bayar: 'Tunai',
      status_bayar: 'Lunas',
      total_bayar: '',
    };

    res.render('pages/transaksi-form', {
      pageTitle: 'Tambah Transaksi',
      action: '/transaksi/store',
      transaksi,
      members: members || [],
      pakets: pakets || [],
      errors: [],
    });
  } catch (err) {
    next(err);
  }
};

exports.store = async (req, res, next) => {
  try {
    await TransaksiModel.create(req.body);
    res.redirect('/transaksi');
  } catch (err) {
    next(err);
  }
};

exports.formEdit = async (req, res, next) => {
  try {
    const transaksi = await TransaksiModel.getById(req.params.id);
    if (!transaksi) return next();

    const [members, pakets] = await Promise.all([
      MemberModel.getAll(),
      PaketModel.getAll(),
    ]);

    res.render('pages/transaksi-form', {
      pageTitle: `Edit Transaksi #${transaksi.id}`,
      action: `/transaksi/update/${transaksi.id}`,
      transaksi,
      members: members || [],
      pakets: pakets || [],
      errors: [],
    });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    await TransaksiModel.update(req.params.id, req.body);
    res.redirect('/transaksi');
  } catch (err) {
    next(err);
  }
};

exports.destroy = async (req, res, next) => {
  try {
    const fnDelete =
      TransaksiModel.delete || TransaksiModel.remove || TransaksiModel.destroy;
    await fnDelete.call(TransaksiModel, req.params.id);
    res.redirect('/transaksi');
  } catch (err) {
    next(err);
  }
};
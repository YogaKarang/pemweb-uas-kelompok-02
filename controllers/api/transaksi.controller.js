const TransaksiModel = require('../../models/transaksi.model');

const parsePositiveInt = (value) => {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
};

const formatDateOnly = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    return value.toISOString().split('T')[0];
  }
  const str = String(value);
  return str.includes('T') ? str.split('T')[0] : str.slice(0, 10);
};

exports.index = async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const rows = await TransaksiModel.getAll();

    const data = q
      ? rows.filter((item) =>
          [
            item.id,
            item.id_member,
            item.id_paket,
            item.metode_bayar,
            item.status_bayar,
            item.nama_member,
            item.nama_paket,
          ]
            .filter((v) => v !== undefined && v !== null)
            .some((v) => String(v).toLowerCase().includes(q))
        )
      : rows;

    return res.status(200).json({
      success: true,
      message: 'Data transaksi berhasil diambil',
      data,
    });
  } catch (err) {
    console.error('[API TRANSAKSI INDEX]', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server',
    });
  }
};

exports.getByQris = async (req, res) => {
  try {
    const data = await TransaksiModel.getByMetodeBayar('QRIS');
    return res.status(200).json({
      success: true,
      message: 'Data transaksi QRIS berhasil diambil',
      data,
    });
  } catch (err) {
    console.error('[API TRANSAKSI QRIS]', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server',
    });
  }
};

exports.show = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID tidak valid' });
    }

    const data = await TransaksiModel.getById(id);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan' });
    }

    return res.status(200).json({
      success: true,
      message: 'Detail transaksi ditemukan',
      data,
    });
  } catch (err) {
    console.error('[API TRANSAKSI SHOW]', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server',
    });
  }
};

exports.store = async (req, res) => {
  try {
    const {
      id_member,
      id_paket,
      tanggal_transaksi,
      metode_bayar,
      status_bayar,
      total_bayar,
    } = req.body || {};

    if (!id_member || !id_paket || !metode_bayar || total_bayar === undefined || total_bayar === '') {
      return res.status(400).json({
        success: false,
        message: 'Field id_member, id_paket, metode_bayar, dan total_bayar wajib diisi',
      });
    }

    const result = await TransaksiModel.create({
      id_member,
      id_paket,
      tanggal_transaksi: formatDateOnly(tanggal_transaksi) || new Date().toISOString().split('T')[0],
      metode_bayar,
      status_bayar: status_bayar || 'Lunas',
      total_bayar,
    });

    const created = await TransaksiModel.getById(result.insertId);
    return res.status(201).json({
      success: true,
      message: 'Transaksi berhasil dibuat',
      data: created || { id: result.insertId },
    });
  } catch (err) {
    console.error('[API TRANSAKSI STORE]', err);
    return res.status(500).json({
      success: false,
      message: 'Gagal menyimpan transaksi',
    });
  }
};

exports.update = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID tidak valid' });
    }

    const existing = await TransaksiModel.getById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan' });
    }

    const body = req.body || {};
    const payload = {
      id_member: body.id_member ?? existing.id_member,
      id_paket: body.id_paket ?? existing.id_paket,
      tanggal_transaksi:
        body.tanggal_transaksi !== undefined
          ? formatDateOnly(body.tanggal_transaksi)
          : formatDateOnly(existing.tanggal_transaksi),
      metode_bayar: body.metode_bayar ?? existing.metode_bayar,
      status_bayar: body.status_bayar ?? existing.status_bayar,
      total_bayar: body.total_bayar ?? existing.total_bayar,
    };

    await TransaksiModel.update(id, payload);
    const updated = await TransaksiModel.getById(id);

    return res.status(200).json({
      success: true,
      message: 'Transaksi berhasil diperbarui',
      data: updated || { id, ...payload },
    });
  } catch (err) {
    console.error('[API TRANSAKSI UPDATE]', err);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui transaksi',
    });
  }
};

exports.destroy = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID tidak valid' });
    }

    const result = await TransaksiModel.delete(id);
    if (!result || result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan' });
    }

    return res.status(200).json({
      success: true,
      message: 'Transaksi berhasil dihapus',
      data: { id },
    });
  } catch (err) {
    console.error('[API TRANSAKSI DELETE]', err);
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus transaksi',
    });
  }
};
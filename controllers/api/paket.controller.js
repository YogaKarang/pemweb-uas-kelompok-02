const Paket = require('../../models/paket.model');

const STATUS_ENUM = ['Aktif', 'Nonaktif'];
const NAMA_REGEX = /^[a-zA-Z0-9\s/&.,()-]{3,60}$/;

const parsePositiveInt = (val) => {
  const num = Number(val);
  return Number.isInteger(num) && num > 0 ? num : null;
};

const validatePaketPayload = (body = {}) => {
  const errors = [];

  const nama_paket = String(body.nama_paket ?? '').trim();
  const durasiRaw = String(body.durasi_hari ?? '').trim();
  const hargaRaw = String(body.harga ?? '').trim();
  const status = String(body.status ?? 'Aktif').trim();
  const rawDeskripsi =
    body.deskripsi === undefined || body.deskripsi === null
      ? ''
      : String(body.deskripsi).trim();
  const deskripsi = rawDeskripsi ? rawDeskripsi : null;

  if (!nama_paket || !NAMA_REGEX.test(nama_paket)) {
    errors.push(
      'Nama paket wajib 3–60 karakter (huruf, angka, spasi, atau / & . , -).'
    );
  }

  const durasi_hari = parsePositiveInt(durasiRaw);
  if (!durasi_hari || durasi_hari > 9999) {
    errors.push('Durasi hari harus bilangan bulat positif (1–9999).');
  }

  const hargaNum = Number(hargaRaw);
  if (hargaRaw === '' || !Number.isFinite(hargaNum) || hargaNum < 0) {
    errors.push('Harga wajib berupa angka valid (minimal 0).');
  }

  if (!STATUS_ENUM.includes(status)) {
    errors.push(`Status paket harus salah satu dari: ${STATUS_ENUM.join(', ')}.`);
  }

  if (rawDeskripsi.length > 300) {
    errors.push('Deskripsi maksimal 300 karakter.');
  }

  return {
    errors,
    data: {
      nama_paket,
      durasi_hari,
      harga: hargaNum,
      deskripsi,
      status,
    },
  };
};

// GET /api/paket?q=
exports.getAll = async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const rows = await Paket.getAll(q);

    return res.status(200).json({
      sukses: true,
      pesan: 'Data paket berhasil diambil.',
      total: rows.length,
      data: rows,
    });
  } catch (err) {
    console.error('[API PAKET GET ALL]', err);
    return res.status(500).json({
      sukses: false,
      pesan: 'Terjadi kesalahan pada server saat mengambil data paket.',
    });
  }
};

// GET /api/paket/:id
exports.getById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        sukses: false,
        pesan: 'ID paket tidak valid.',
      });
    }

    const paket = await Paket.getById(id);
    if (!paket) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Data paket tidak ditemukan.',
      });
    }

    return res.status(200).json({
      sukses: true,
      pesan: 'Detail paket berhasil diambil.',
      data: paket,
    });
  } catch (err) {
    console.error('[API PAKET GET BY ID]', err);
    return res.status(500).json({
      sukses: false,
      pesan: 'Terjadi kesalahan pada server saat mengambil detail paket.',
    });
  }
};

// POST /api/paket
exports.create = async (req, res) => {
  try {
    const { errors, data } = validatePaketPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        sukses: false,
        pesan: errors.join(' '),
      });
    }

    const insertId = await Paket.create(data);
    const created = await Paket.getById(insertId);

    return res.status(201).json({
      sukses: true,
      pesan: 'Paket membership berhasil ditambahkan.',
      data: created,
    });
  } catch (err) {
    console.error('[API PAKET CREATE]', err);
    return res.status(500).json({
      sukses: false,
      pesan: 'Terjadi kesalahan pada server saat menambahkan paket.',
    });
  }
};

// PUT /api/paket/:id
exports.update = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        sukses: false,
        pesan: 'ID paket tidak valid.',
      });
    }

    const existing = await Paket.getById(id);
    if (!existing) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Data paket tidak ditemukan.',
      });
    }

    const { errors, data } = validatePaketPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        sukses: false,
        pesan: errors.join(' '),
      });
    }

    await Paket.update(id, data);
    const updated = await Paket.getById(id);

    return res.status(200).json({
      sukses: true,
      pesan: 'Paket membership berhasil diperbarui.',
      data: updated,
    });
  } catch (err) {
    console.error('[API PAKET UPDATE]', err);
    return res.status(500).json({
      sukses: false,
      pesan: 'Terjadi kesalahan pada server saat memperbarui paket.',
    });
  }
};

// DELETE /api/paket/:id
exports.remove = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        sukses: false,
        pesan: 'ID paket tidak valid.',
      });
    }

    const existing = await Paket.getById(id);
    if (!existing) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Data paket tidak ditemukan.',
      });
    }

    await Paket.delete(id);

    return res.status(200).json({
      sukses: true,
      pesan: 'Paket membership berhasil dihapus.',
      data: { id },
    });
  } catch (err) {
    if (err && (err.code === 'ER_ROW_IS_REFERENCED_2' || err.errno === 1451)) {
      return res.status(409).json({
        sukses: false,
        pesan: 'Paket tidak dapat dihapus karena masih digunakan pada data transaksi.',
      });
    }

    console.error('[API PAKET DELETE]', err);
    return res.status(500).json({
      sukses: false,
      pesan: 'Terjadi kesalahan pada server saat menghapus paket.',
    });
  }
};
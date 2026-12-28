const BookingModel = require('../../models/booking.model');

const JENIS_ENUM = ['Gym Bebas', 'Kelas Yoga', 'Zumba', 'Personal Trainer'];
const STATUS_ENUM = ['Dipesan', 'Selesai', 'Dibatalkan'];
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const parsePositiveInt = (val) => {
  const num = Number(val);
  return Number.isInteger(num) && num > 0 ? num : null;
};

const validateBookingPayload = (body = {}) => {
  const errors = [];
  const id_member = parsePositiveInt(body.id_member);
  const jenis_latihan = String(body.jenis_latihan || '').trim();
  const tanggal_booking = String(body.tanggal_booking || body.tanggal_iso || '').trim();
  const jam_mulai = String(body.jam_mulai || '').trim().slice(0, 5);
  const status = String(body.status || 'Dipesan').trim();
  const rawCatatan = body.catatan === undefined || body.catatan === null ? '' : String(body.catatan).trim();
  const catatan = rawCatatan ? rawCatatan : null;

  if (!id_member) errors.push('Kolom id_member harus berupa angka positif.');
  if (!JENIS_ENUM.includes(jenis_latihan)) {
    errors.push(`Kolom jenis_latihan harus salah satu dari: ${JENIS_ENUM.join(', ')}.`);
  }
  if (!DATE_REGEX.test(tanggal_booking)) {
    errors.push('Kolom tanggal_booking wajib berformat YYYY-MM-DD.');
  }
  if (!TIME_REGEX.test(jam_mulai)) {
    errors.push('Kolom jam_mulai wajib berformat HH:MM.');
  }
  if (!STATUS_ENUM.includes(status)) {
    errors.push(`Kolom status harus salah satu dari: ${STATUS_ENUM.join(', ')}.`);
  }
  if (catatan && catatan.length > 200) {
    errors.push('Kolom catatan maksimal 200 karakter.');
  }

  return {
    errors,
    data: { id_member, jenis_latihan, tanggal_booking, jam_mulai, status, catatan },
  };
};

// GET /api/booking?q=...
exports.index = async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const rows = await BookingModel.findAll(q);
    return res.status(200).json({
      sukses: true,
      pesan: 'Data booking berhasil dimuat.',
      total: rows.length,
      data: rows,
    });
  } catch (err) {
    console.error('[API GET /api/booking]', err);
    return res.status(500).json({
      sukses: false,
      pesan: 'Terjadi kesalahan saat memuat data booking.',
    });
  }
};

// GET /api/booking/:id
exports.show = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        sukses: false,
        pesan: 'ID booking tidak valid.',
      });
    }

    const row = await BookingModel.findById(id);
    if (!row) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Data booking tidak ditemukan.',
      });
    }

    return res.status(200).json({
      sukses: true,
      pesan: 'Detail booking berhasil dimuat.',
      total: 1,
      data: row,
    });
  } catch (err) {
    console.error('[API GET /api/booking/:id]', err);
    return res.status(500).json({
      sukses: false,
      pesan: 'Terjadi kesalahan saat mengambil detail booking.',
    });
  }
};

// POST /api/booking
exports.create = async (req, res) => {
  try {
    const { errors, data } = validateBookingPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        sukses: false,
        pesan: `Validasi gagal: ${errors.join(' ')}`,
      });
    }

    const allowed = await BookingModel.memberAllowed(data.id_member);
    if (!allowed) {
      return res.status(400).json({
        sukses: false,
        pesan: 'Member tidak ditemukan atau tidak berstatus Aktif.',
      });
    }

    const insertId = await BookingModel.create(data);
    const created = await BookingModel.findById(insertId);

    return res.status(201).json({
      sukses: true,
      pesan: 'Booking berhasil ditambahkan.',
      total: 1,
      data: { insertId, ...created },
    });
  } catch (err) {
    console.error('[API POST /api/booking]', err);
    return res.status(500).json({
      sukses: false,
      pesan: 'Terjadi kesalahan saat menyimpan booking.',
    });
  }
};

// PUT /api/booking/:id
exports.update = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        sukses: false,
        pesan: 'ID booking tidak valid.',
      });
    }

    const existing = await BookingModel.findById(id);
    if (!existing) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Data booking tidak ditemukan.',
      });
    }

    const { errors, data } = validateBookingPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        sukses: false,
        pesan: `Validasi gagal: ${errors.join(' ')}`,
      });
    }

    const allowed = await BookingModel.memberAllowed(data.id_member, existing.id_member);
    if (!allowed) {
      return res.status(400).json({
        sukses: false,
        pesan: 'Member tidak ditemukan atau tidak berstatus Aktif.',
      });
    }

    await BookingModel.update(id, data);
    const updated = await BookingModel.findById(id);

    return res.status(200).json({
      sukses: true,
      pesan: 'Booking berhasil diperbarui.',
      total: 1,
      data: updated,
    });
  } catch (err) {
    console.error('[API PUT /api/booking/:id]', err);
    return res.status(500).json({
      sukses: false,
      pesan: 'Terjadi kesalahan saat memperbarui booking.',
    });
  }
};

// DELETE /api/booking/:id
exports.remove = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        sukses: false,
        pesan: 'ID booking tidak valid.',
      });
    }

    const affectedRows = await BookingModel.remove(id);
    if (affectedRows === 0) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Data booking tidak ditemukan.',
      });
    }

    return res.status(200).json({
      sukses: true,
      pesan: 'Booking berhasil dihapus.',
      total: 0,
      data: { id },
    });
  } catch (err) {
    console.error('[API DELETE /api/booking/:id]', err);
    return res.status(500).json({
      sukses: false,
      pesan: 'Terjadi kesalahan saat menghapus booking.',
    });
  }
};
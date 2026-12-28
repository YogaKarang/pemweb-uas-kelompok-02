const Member = require('../../models/member.model');

const kirimGalat = (res, status, pesan) => res.status(status).json({ sukses: false, pesan });

const galatServer = (res, err) => {
  console.error('[API member]', err);
  return kirimGalat(res, 500, 'Terjadi kesalahan pada server.');
};

const ambilData = (body = {}) => {
  const teks = (v) => String(v ?? '').trim();
  return {
    nama: teks(body.nama),
    no_hp: teks(body.no_hp),
    email: teks(body.email),
    jenis_kelamin: teks(body.jenis_kelamin),
    tanggal_lahir: teks(body.tanggal_lahir),
    status: teks(body.status),
  };
};

const tanggalValid = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().startsWith(s) && t <= new Date();
};

// Aturannya disamakan dengan validasi di public/js/member.js
const validasi = (d) => {
  const errors = [];
  if (!/^[a-zA-Z\s'.]{3,60}$/.test(d.nama)) errors.push('Nama harus 3-60 huruf.');
  if (!/^(08|\+628)\d{8,12}$/.test(d.no_hp)) errors.push('No HP harus diawali 08 atau +628.');
  if (d.email && (d.email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))) {
    errors.push('Format email tidak valid.');
  }
  if (!['Laki-laki', 'Perempuan'].includes(d.jenis_kelamin)) errors.push('Jenis kelamin wajib dipilih.');
  if (!tanggalValid(d.tanggal_lahir)) errors.push('Tanggal lahir tidak valid.');
  if (!['Aktif', 'Nonaktif'].includes(d.status)) errors.push('Status wajib dipilih.');
  return errors;
};

exports.index = async (req, res) => {
  try {
    const data = await Member.getAll(String(req.query.q || '').trim());
    res.status(200).json({ sukses: true, pesan: 'Data member berhasil dimuat.', total: data.length, data });
  } catch (err) {
    galatServer(res, err);
  }
};

exports.show = async (req, res) => {
  try {
    const data = await Member.getById(req.params.id);
    if (!data) return kirimGalat(res, 404, 'Member tidak ditemukan.');
    res.status(200).json({ sukses: true, pesan: 'Detail member berhasil dimuat.', data });
  } catch (err) {
    galatServer(res, err);
  }
};

exports.create = async (req, res) => {
  try {
    const d = ambilData(req.body);
    const errors = validasi(d);
    if (errors.length) return kirimGalat(res, 400, `Validasi gagal: ${errors.join(' ')}`);

    const insertId = await Member.create(d);
    const data = await Member.getById(insertId);
    res.status(201).json({ sukses: true, pesan: 'Member berhasil ditambahkan.', insertId, data });
  } catch (err) {
    galatServer(res, err);
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    if (!(await Member.getById(id))) return kirimGalat(res, 404, 'Member tidak ditemukan.');

    const d = ambilData(req.body);
    const errors = validasi(d);
    if (errors.length) return kirimGalat(res, 400, `Validasi gagal: ${errors.join(' ')}`);

    await Member.update(id, d);
    const data = await Member.getById(id);
    res.status(200).json({ sukses: true, pesan: 'Member berhasil diperbarui.', data });
  } catch (err) {
    galatServer(res, err);
  }
};

exports.remove = async (req, res) => {
  try {
    const jumlah = await Member.remove(req.params.id);
    if (jumlah === 0) return kirimGalat(res, 404, 'Member tidak ditemukan.');
    res.status(200).json({ sukses: true, pesan: 'Member berhasil dihapus.' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return kirimGalat(res, 400, 'Member masih dipakai di data transaksi atau booking.');
    }
    galatServer(res, err);
  }
};

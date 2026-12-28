const db = require('../config/database');

const Paket = {
  async getAll(q = '') {
    const keyword = String(q || '').trim();
    if (keyword) {
      const like = `%${keyword}%`;
      const [rows] = await db.execute(
        `SELECT id, nama_paket, durasi_hari, harga, deskripsi, status
         FROM paket_membership
         WHERE nama_paket LIKE ?
            OR deskripsi LIKE ?
            OR CAST(durasi_hari AS CHAR) LIKE ?
            OR CAST(harga AS CHAR) LIKE ?
         ORDER BY id DESC`,
        [like, like, like, like]
      );
      return rows;
    }

    const [rows] = await db.execute(
      `SELECT id, nama_paket, durasi_hari, harga, deskripsi, status
       FROM paket_membership
       ORDER BY id DESC`
    );
    return rows;
  },

  async getById(id) {
    const [rows] = await db.execute(
      `SELECT id, nama_paket, durasi_hari, harga, deskripsi, status
       FROM paket_membership
       WHERE id = ?`,
      [id]
    );
    return rows[0];
  },

  async create({ nama_paket, durasi_hari, harga, deskripsi, status }) {
    const [result] = await db.execute(
      `INSERT INTO paket_membership (nama_paket, durasi_hari, harga, deskripsi, status)
       VALUES (?, ?, ?, ?, ?)`,
      [nama_paket, durasi_hari, harga, deskripsi, status]
    );
    return result.insertId;
  },

  async update(id, { nama_paket, durasi_hari, harga, deskripsi, status }) {
    const [result] = await db.execute(
      `UPDATE paket_membership
       SET nama_paket = ?, durasi_hari = ?, harga = ?, deskripsi = ?, status = ?
       WHERE id = ?`,
      [nama_paket, durasi_hari, harga, deskripsi, status, id]
    );
    return result.affectedRows;
  },

  async delete(id) {
    const [result] = await db.execute(
      'DELETE FROM paket_membership WHERE id = ?',
      [id]
    );
    return result.affectedRows;
  },
};

module.exports = Paket;
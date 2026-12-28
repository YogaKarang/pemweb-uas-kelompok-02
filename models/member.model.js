const db = require('../config/database');

const kolom = `id, nama, no_hp, email, jenis_kelamin,
  DATE_FORMAT(tanggal_lahir, '%Y-%m-%d') AS tanggal_lahir, status`;

exports.getAll = async (q = '') => {
  const cari = `%${q}%`;
  const [rows] = await db.execute(
    `SELECT ${kolom} FROM member
     WHERE nama LIKE ? OR no_hp LIKE ? OR email LIKE ?
     ORDER BY id DESC`,
    [cari, cari, cari]
  );
  return rows;
};

exports.getById = async (id) => {
  const [rows] = await db.execute(`SELECT ${kolom} FROM member WHERE id = ?`, [id]);
  return rows[0];
};

exports.create = async (d) => {
  const [result] = await db.execute(
    'INSERT INTO member (nama, no_hp, email, jenis_kelamin, tanggal_lahir, status) VALUES (?, ?, ?, ?, ?, ?)',
    [d.nama, d.no_hp, d.email || null, d.jenis_kelamin, d.tanggal_lahir, d.status]
  );
  return result.insertId;
};

exports.update = async (id, d) => {
  await db.execute(
    'UPDATE member SET nama = ?, no_hp = ?, email = ?, jenis_kelamin = ?, tanggal_lahir = ?, status = ? WHERE id = ?',
    [d.nama, d.no_hp, d.email || null, d.jenis_kelamin, d.tanggal_lahir, d.status, id]
  );
};

exports.remove = async (id) => {
  const [result] = await db.execute('DELETE FROM member WHERE id = ?', [id]);
  return result.affectedRows;
};
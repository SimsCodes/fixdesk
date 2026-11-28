import mysql from 'mysql2/promise';
import { createApp } from './app.js';

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || 'fixdesk',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  connectionLimit: 5,
});

const columns = 'id, title, description, priority, status, created_at AS createdAt';

async function getTicket(id, connection = pool) {
  const [rows] = await connection.execute(`SELECT ${columns} FROM tickets WHERE id = ?`, [id]);
  return rows[0];
}

const tickets = {
  async list() {
    const [rows] = await pool.query(`SELECT ${columns} FROM tickets ORDER BY id DESC`);
    return rows;
  },
  async create({ title, description, priority }) {
    const [result] = await pool.execute(
      'INSERT INTO tickets (title, description, priority) VALUES (?, ?, ?)',
      [title, description, priority],
    );
    return getTicket(result.insertId);
  },
  async updateStatus(id, status) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.execute('UPDATE tickets SET status = ? WHERE id = ?', [status, id]);
      const ticket = await getTicket(id, connection);
      await connection.commit();
      return ticket;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },
};

try {
  await pool.query('SELECT id FROM tickets LIMIT 0');
  createApp(tickets).listen(3001, '127.0.0.1', () => {
    console.log('FixDesk API listening at http://127.0.0.1:3001');
  });
} catch (error) {
  console.error('Could not connect to the FixDesk database. Check .env and run database/schema.sql.', error.code);
  await pool.end();
  process.exitCode = 1;
}


import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  if (!process.env.DATABASE_URL) {
    return res.status(500).json({
      ok: false,
      message: 'DATABASE_URL belum dikonfigurasi',
    });
  }

  try {
    const sql = neon(process.env.DATABASE_URL);
    const result = await sql`SELECT 1 AS connected`;

    return res.status(200).json({
      ok: result[0]?.connected === 1,
      message: 'Koneksi database berhasil',
    });
  } catch (error) {
    console.error('Database connection failed:', error.message);

    return res.status(500).json({
      ok: false,
      message: 'Koneksi database gagal',
    });
  }
}

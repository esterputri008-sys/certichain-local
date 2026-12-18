
import { getSql, getCookie, hashToken, clearSessionCookie } from './_lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      ok: false,
      message: 'Method not allowed',
    });
  }

  try {
    const token = getCookie(req, 'cc_session');

    if (token) {
      const sql = getSql();

      await sql`
        DELETE FROM auth_sessions
        WHERE token_hash = ${hashToken(token)}
      `;
    }

    clearSessionCookie(res);

    return res.status(200).json({
      ok: true,
      message: 'Logout berhasil',
    });
  } catch (error) {
    console.error('Logout error:', error.message);

    return res.status(500).json({
      ok: false,
      message: 'Logout gagal',
    });
  }
}

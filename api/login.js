
import bcrypt from 'bcryptjs';
import {
  getSql,
  newToken,
  hashToken,
  setSessionCookie,
} from './_lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  try {
    const body =
  typeof req.body === 'string'
    ? JSON.parse(req.body)
    : req.body || {};

const { email, password } = body;

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        ok: false,
        message: 'Email dan password wajib diisi',
      });
    }

    const sql = getSql();
    const users = await sql`
      SELECT id, name, email, role, password_hash
      FROM users
      WHERE email = ${email.trim().toLowerCase()}
        AND status = 'active'
      LIMIT 1
    `;

    const user = users[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({
        ok: false,
        message: 'Email atau password salah',
      });
    }

    const token = newToken();

    await sql`
      INSERT INTO auth_sessions (user_id, token_hash, expires_at)
      VALUES (
        ${user.id},
        ${hashToken(token)},
        NOW() + INTERVAL '7 days'
      )
    `;

    setSessionCookie(res, token);

    return res.status(200).json({
      ok: true,
      message: 'Login berhasil',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({
      ok: false,
      message: 'Login gagal',
    });
  }
}

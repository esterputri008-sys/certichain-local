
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
    const { name, email, password, role } = req.body || {};

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      password.length < 10 ||
      password.length > 72 ||
      !['producer', 'consumer'].includes(role)
    ) {
      return res.status(400).json({
        ok: false,
        message: 'Data tidak valid. Password minimal 10 karakter.',
      });
    }

    const sql = getSql();
    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 12);

    const users = await sql`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (
        ${name.trim()},
        ${normalizedEmail},
        ${passwordHash},
        ${role}
      )
      RETURNING id, name, email, role
    `;

    const user = users[0];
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

    return res.status(201).json({
      ok: true,
      message: 'Registrasi berhasil',
      user,
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        ok: false,
        message: 'Email sudah terdaftar',
      });
    }

    console.error('Registration error:', error.message);
    return res.status(500).json({
      ok: false,
      message: 'Registrasi gagal',
    });
  }
}

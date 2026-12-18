
import { neon } from '@neondatabase/serverless';
import { randomBytes, createHash } from 'node:crypto';

export function getSql() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL belum dikonfigurasi');
  }
  return neon(process.env.DATABASE_URL);
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function newToken() {
  return randomBytes(32).toString('hex');
}

export function getCookie(req, name) {
  const cookies = (req.headers.cookie || '').split(';');
  const item = cookies.find((part) => part.trim().startsWith(`${name}=`));
  return item ? decodeURIComponent(item.trim().slice(name.length + 1)) : null;
}

export function setSessionCookie(res, token, maxAge = 604800) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `cc_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`
  );
}

export function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `cc_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`
  );
}

export async function getCurrentUser(req) {
  const token = getCookie(req, 'cc_session');
  if (!token) return null;

  const sql = getSql();
  const rows = await sql`
    SELECT u.id, u.name, u.email, u.role
    FROM auth_sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${hashToken(token)}
      AND s.expires_at > NOW()
      AND u.status = 'active'
    LIMIT 1
  `;

  return rows[0] || null;
}

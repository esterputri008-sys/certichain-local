
import { getCurrentUser } from './_lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      ok: false,
      message: 'Method not allowed',
    });
  }

  try {
    const user = await getCurrentUser(req);

    if (!user) {
      return res.status(401).json({
        ok: false,
        message: 'Belum login',
      });
    }

    return res.status(200).json({
      ok: true,
      user,
    });
  } catch (error) {
    console.error('Session check error:', error.message);

    return res.status(500).json({
      ok: false,
      message: 'Gagal memeriksa sesi',
    });
  }
}

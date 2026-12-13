import bcrypt from 'bcryptjs';
import { pool } from '../db/pool';

async function createAdmin(): Promise<void> {
  const email = process.env.BOOKHAVEN_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOKHAVEN_ADMIN_PASSWORD;
  const fullName = process.env.BOOKHAVEN_ADMIN_NAME?.trim() || 'Raga Books Admin';
  if (!email || !password) {
    throw new Error('Set BOOKHAVEN_ADMIN_EMAIL and BOOKHAVEN_ADMIN_PASSWORD before running this command');
  }
  if (password.length < 16) {
    throw new Error('Admin password must contain at least 16 characters');
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    await pool.execute(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES (?, ?, ?, 'admin')`,
      [email, passwordHash, fullName]
    );
    console.log(`Administrator created: ${email}`);
  } finally {
    await pool.end();
  }
}

createAdmin().catch((error: unknown) => {
  console.error('Unable to create administrator:', error);
  process.exitCode = 1;
});

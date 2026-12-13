import fs from 'node:fs/promises';
import path from 'node:path';
import { pool, type RowDataPacket } from '../db/pool';

async function migrate(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(255) NOT NULL PRIMARY KEY,
        applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
      )
    `);
    const migrationDirectory = path.resolve(process.cwd(), 'migrations');
    const files = (await fs.readdir(migrationDirectory))
      .filter((name) => /^\d+_[a-z0-9_-]+\.sql$/i.test(name))
      .sort();
    const [appliedRows] = await connection.query<(RowDataPacket & { filename: string })[]>(
      'SELECT filename FROM schema_migrations'
    );
    const applied = new Set(appliedRows.map((row) => row.filename));

    for (const filename of files) {
      if (applied.has(filename)) continue;
      const contents = await fs.readFile(path.join(migrationDirectory, filename), 'utf8');
      const statements = contents
        .split(';')
        .map((statement) => statement.trim())
        .filter((statement) => statement.length > 0);
      console.log(`Applying ${filename}`);
      for (const statement of statements) {
        await connection.query(statement);
      }
      await connection.execute('INSERT INTO schema_migrations (filename) VALUES (?)', [filename]);
    }
    console.log('Database migrations are up to date');
  } finally {
    connection.release();
    await pool.end();
  }
}

migrate().catch((error: unknown) => {
  console.error('Database migration failed:', error);
  process.exitCode = 1;
});

import type { PoolConnection, ResultSetHeader, RowDataPacket } from '../db/pool';

export async function getOrCreateActiveCart(connection: PoolConnection, userId: number): Promise<number> {
  await connection.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [userId]);
  const [rows] = await connection.execute<(RowDataPacket & { id: string })[]>(
    "SELECT id FROM carts WHERE user_id = ? AND status = 'active' LIMIT 1 FOR UPDATE",
    [userId]
  );
  if (rows[0]) return Number(rows[0].id);
  const [result] = await connection.execute<ResultSetHeader>(
    "INSERT INTO carts (user_id, status) VALUES (?, 'active') RETURNING id",
    [userId]
  );
  return Number(result.insertId);
}

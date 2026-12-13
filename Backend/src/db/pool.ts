import mysql, {
  type ExecuteValues,
  type Pool as MySqlPool,
  type PoolConnection as MySqlPoolConnection,
  type RowDataPacket as MySqlRowDataPacket
} from 'mysql2/promise';
import { env } from '../config/env';
import { normalizeMysqlSql } from './mysql-sql';

export type RowDataPacket = Record<string, any>;

export interface ResultSetHeader {
  insertId: number;
  affectedRows: number;
}

function isMutationResult(result: unknown): result is { insertId?: number; affectedRows: number } {
  return typeof result === 'object' && result !== null && 'affectedRows' in result;
}

function formatResult<T>(result: unknown): T {
  if (Array.isArray(result)) return result as T;
  if (!isMutationResult(result)) throw new Error('Unexpected result returned by MySQL driver');
  return {
    insertId: Number(result.insertId ?? 0),
    affectedRows: result.affectedRows
  } as T;
}

export class PoolConnection {
  constructor(private readonly client: MySqlPoolConnection) {}

  async execute<T = RowDataPacket[]>(
    sql: string,
    params: ExecuteValues[] = []
  ): Promise<[T, any]> {
    const [result, fields] = await this.client.execute(
      normalizeMysqlSql(sql),
      params
    );
    return [formatResult<T>(result), fields];
  }

  async query<T = RowDataPacket[]>(
    sql: string,
    params: ExecuteValues[] = []
  ): Promise<[T, any]> {
    return this.execute<T>(sql, params);
  }

  async beginTransaction(): Promise<void> {
    await this.client.beginTransaction();
  }

  async commit(): Promise<void> {
    await this.client.commit();
  }

  async rollback(): Promise<void> {
    await this.client.rollback();
  }

  release(): void {
    this.client.release();
  }
}

const mysqlPool: MySqlPool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  database: env.DB_NAME,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  connectionLimit: env.DB_CONNECTION_LIMIT,
  waitForConnections: true,
  charset: 'utf8mb4'
});

export const pool = {
  async execute<T = RowDataPacket[]>(
    sql: string,
    params: ExecuteValues[] = []
  ): Promise<[T, any]> {
    const [result, fields] = await mysqlPool.execute(
      normalizeMysqlSql(sql),
      params
    );
    return [formatResult<T>(result), fields];
  },

  async query<T = RowDataPacket[]>(
    sql: string,
    params: ExecuteValues[] = []
  ): Promise<[T, any]> {
    return this.execute<T>(sql, params);
  },

  async getConnection(): Promise<PoolConnection> {
    return new PoolConnection(await mysqlPool.getConnection());
  },

  async end(): Promise<void> {
    await mysqlPool.end();
  }
};

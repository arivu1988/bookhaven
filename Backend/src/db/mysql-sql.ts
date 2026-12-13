export function normalizeMysqlSql(sql: string): string {
  return sql
    .replace(/\s+RETURNING\s+id\s*;?\s*$/i, '')
    .replace(/"([A-Za-z_][A-Za-z0-9_]*)"/g, '`$1`');
}

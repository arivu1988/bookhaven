import { describe, expect, it } from 'vitest';
import { normalizeMysqlSql } from './mysql-sql';

describe('normalizeMysqlSql', () => {
  it('converts quoted PostgreSQL-style identifiers to MySQL identifiers', () => {
    expect(normalizeMysqlSql('SELECT id AS "bookId", auth."authorNames" FROM books'))
      .toBe('SELECT id AS `bookId`, auth.`authorNames` FROM books');
  });

  it('removes a trailing id returning clause for MySQL inserts', () => {
    expect(normalizeMysqlSql('INSERT INTO books (title) VALUES (?) RETURNING id'))
      .toBe('INSERT INTO books (title) VALUES (?)');
  });

  it('leaves normal MySQL statements untouched', () => {
    expect(normalizeMysqlSql('SELECT id FROM books WHERE id = ?')).toBe('SELECT id FROM books WHERE id = ?');
  });
});

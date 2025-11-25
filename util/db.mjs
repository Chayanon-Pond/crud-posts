import * as pg from 'pg';

export class Database {
    pool
  constructor() {
    this.pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }
}
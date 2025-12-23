import { remult } from 'remult';
import { PostgresDataProvider } from 'remult/postgres';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL || 
  `postgresql://${process.env.DB_USER || 'postgres'}:${process.env.DB_PASSWORD || 'postgres'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'home_management'}`;

const pool = new Pool({
  connectionString,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

export const dataProvider = new PostgresDataProvider(pool);

remult.dataProvider = dataProvider;

export { pool };









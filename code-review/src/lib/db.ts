import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

/**
 * PostgreSQL connection pool.
 *
 * A connection string (DATABASE_URL, or POSTGRES_URL as injected by Vercel's Neon integration)
 * takes precedence; otherwise the individual DB_* variables are used.
 */
const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

const pool = connectionString
  ? new Pool({ connectionString, ssl: { rejectUnauthorized: false }, max: 5 })
  : new Pool({
      user: process.env.DB_USER || 'postgres',
      host: process.env.DB_HOST || 'localhost',
      database: process.env.DB_NAME || 'code_review_platform',
      password: process.env.DB_PASSWORD,
      port: parseInt(process.env.DB_PORT || '5432'),
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    });

// Test the database connection
pool.query('SELECT NOW()', (err) => {
  if (err) {
    console.warn('Database connection warning:', err.message);
    console.warn('The application will use in-memory storage until database is properly configured.');
  } else {
    console.log('Database connected successfully');
  }
});

export { pool };

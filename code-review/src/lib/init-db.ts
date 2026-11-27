import { pool } from './db';

/**
 * Creates every table, index and column the app needs. Idempotent: safe to run on each cold start.
 * Throws if the database is unreachable, so callers can report the real status.
 */
async function createSchema() {
  await pool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      full_name VARCHAR(255),
      phone VARCHAR(50),
      bio TEXT,
      avatar_url TEXT,
      is_guest BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS reviews (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      language VARCHAR(100) NOT NULL,
      status VARCHAR(50) DEFAULT 'In Progress',
      author_id UUID REFERENCES users(id) ON DELETE CASCADE,
      issues INTEGER DEFAULT 0,
      current_code TEXT,
      baseline_time_complexity VARCHAR(100),
      baseline_space_complexity VARCHAR(100),
      baseline_loc INTEGER,
      version INTEGER DEFAULT 1,
      sandbox_owner UUID REFERENCES users(id) ON DELETE CASCADE,
      is_showcase BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS comments (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
      author_id UUID REFERENCES users(id),
      text TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS review_history (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      author_id UUID REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS audit_log (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id UUID REFERENCES users(id),
      action VARCHAR(255) NOT NULL,
      details TEXT,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Results of "Analyze", so "Save" can reuse them instead of calling the AI a second time.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS analysis_cache (
      review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
      code_hash CHAR(64) NOT NULL,
      time_complexity VARCHAR(100) NOT NULL,
      space_complexity VARCHAR(100) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (review_id, code_hash)
    )
  `);

  // Columns added after the first release (databases created by older versions).
  await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT FALSE');
  await pool.query('ALTER TABLE reviews ADD COLUMN IF NOT EXISTS sandbox_owner UUID REFERENCES users(id) ON DELETE CASCADE');
  await pool.query('ALTER TABLE reviews ADD COLUMN IF NOT EXISTS is_showcase BOOLEAN NOT NULL DEFAULT FALSE');

  for (const sql of [
    'CREATE INDEX IF NOT EXISTS idx_reviews_author_id ON reviews(author_id)',
    'CREATE INDEX IF NOT EXISTS idx_reviews_sandbox_owner ON reviews(sandbox_owner)',
    'CREATE INDEX IF NOT EXISTS idx_comments_review_id ON comments(review_id)',
    'CREATE INDEX IF NOT EXISTS idx_comments_author_id ON comments(author_id)',
    'CREATE INDEX IF NOT EXISTS idx_review_history_review_id ON review_history(review_id)',
    'CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON audit_log(user_id)',
  ]) {
    await pool.query(sql);
  }
}

let ready: Promise<void> | null = null;

/** Runs the schema setup once per server instance; retries on the next call if it failed. */
export function ensureSchema(): Promise<void> {
  ready ??= createSchema().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}

export default ensureSchema;

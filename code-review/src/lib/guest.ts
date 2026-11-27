import { randomBytes } from 'crypto';
import * as bcrypt from 'bcrypt';
import { pool } from './db';
import { calculateLOC } from './loc';
import {
  SHOWCASE_ANALYSES,
  SHOWCASE_DESCRIPTION,
  SHOWCASE_TITLE,
  SHOWCASE_VERSIONS,
} from './showcase-data';

/**
 * Guest access for visitors (e.g. recruiters) who want to explore without registering.
 *
 * Each "Continue as guest" click creates a private, throwaway account and a private copy of the
 * showcase review, so visitors never see or overwrite each other's work. Guest accounts and their
 * data are deleted after GUEST_TTL_HOURS.
 */

const GUEST_TTL_HOURS = 24;
const PARAG_EMAIL = 'parag.mohare@showcase.code-review';

let schemaReady: Promise<void> | null = null;

/** Adds the guest/showcase columns once per server instance (idempotent). */
export function ensureGuestSchema(): Promise<void> {
  schemaReady ??= (async () => {
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT FALSE');
    await pool.query(
      'ALTER TABLE reviews ADD COLUMN IF NOT EXISTS sandbox_owner UUID REFERENCES users(id) ON DELETE CASCADE'
    );
    await pool.query('ALTER TABLE reviews ADD COLUMN IF NOT EXISTS is_showcase BOOLEAN NOT NULL DEFAULT FALSE');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_reviews_sandbox_owner ON reviews(sandbox_owner)');
  })().catch((err) => {
    schemaReady = null; // retry on the next call
    throw err;
  });
  return schemaReady;
}

/** A password hash nobody knows, so showcase and guest accounts can't be logged into directly. */
async function unusablePasswordHash() {
  return bcrypt.hash(randomBytes(32).toString('hex'), 10);
}

async function ensureParagUser(): Promise<string> {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [PARAG_EMAIL]);
  if (existing.rows[0]) return existing.rows[0].id;
  const created = await pool.query(
    `INSERT INTO users (name, email, password_hash, full_name, bio)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [
      'Parag Mohare',
      PARAG_EMAIL,
      await unusablePasswordHash(),
      'Parag Mohare',
      'Author of the showcase review.',
    ]
  );
  return created.rows[0].id;
}

/** Removes guest accounts older than the TTL, with everything they created. */
async function cleanupExpiredGuests() {
  const expired = `SELECT id FROM users WHERE is_guest AND created_at < NOW() - INTERVAL '${GUEST_TTL_HOURS} hours'`;
  // Rows that reference users without ON DELETE CASCADE go first.
  await pool.query(`DELETE FROM audit_log WHERE user_id IN (${expired})`);
  await pool.query(`DELETE FROM comments WHERE author_id IN (${expired})`);
  await pool.query(`DELETE FROM review_history WHERE author_id IN (${expired})`);
  await pool.query(`DELETE FROM reviews WHERE sandbox_owner IN (${expired}) OR author_id IN (${expired})`);
  await pool.query(`DELETE FROM users WHERE id IN (${expired})`);
}

function analysisComment(key: keyof typeof SHOWCASE_ANALYSES) {
  const a = SHOWCASE_ANALYSES[key];
  const v = SHOWCASE_VERSIONS[key];
  return [
    `${v.label}: analysed with the AI reviewer and saved.`,
    `Time ${a.timeComplexity}, space ${a.spaceComplexity}, ${calculateLOC(v.code)} lines.`,
    ...a.findings.map((f) => `- ${f}`),
  ].join('\n');
}

/** Gives a guest their own copy of the showcase review: v1 in history, v2 as the saved code. */
async function createShowcaseCopy(guestId: string, paragId: string) {
  const v2 = SHOWCASE_VERSIONS.sortTwoPointers.code;
  const a2 = SHOWCASE_ANALYSES.sortTwoPointers;
  const review = await pool.query(
    `INSERT INTO reviews (title, description, language, status, author_id, current_code,
       baseline_time_complexity, baseline_space_complexity, baseline_loc, version,
       sandbox_owner, is_showcase, created_at, updated_at)
     VALUES ($1, $2, 'python', 'In Progress', $3, $4, $5, $6, $7, 3, $8, TRUE,
       NOW() - INTERVAL '10 minutes', NOW() - INTERVAL '4 minutes')
     RETURNING id`,
    [SHOWCASE_TITLE, SHOWCASE_DESCRIPTION, paragId, v2, a2.timeComplexity, a2.spaceComplexity, calculateLOC(v2), guestId]
  );
  const reviewId = review.rows[0].id;

  // Version 1 was saved first, then replaced by version 2, so it lives in the change history.
  await pool.query(
    `INSERT INTO review_history (review_id, code, author_id, created_at)
     VALUES ($1, $2, $3, NOW() - INTERVAL '4 minutes')`,
    [reviewId, SHOWCASE_VERSIONS.bruteForce.code, paragId]
  );
  await pool.query(
    `INSERT INTO comments (review_id, author_id, text, created_at) VALUES
       ($1, $2, $3, NOW() - INTERVAL '8 minutes'),
       ($1, $2, $4, NOW() - INTERVAL '4 minutes')`,
    [reviewId, paragId, analysisComment('bruteForce'), analysisComment('sortTwoPointers')]
  );
  return reviewId as string;
}

/** Creates a guest account with its own showcase review. Returns the new user's id. */
export async function createGuestAccount(): Promise<string> {
  await ensureGuestSchema();
  await cleanupExpiredGuests().catch((err) => console.warn('Guest cleanup failed:', err));

  const suffix = randomBytes(4).toString('hex');
  const guest = await pool.query(
    `INSERT INTO users (name, email, password_hash, full_name, bio, is_guest)
     VALUES ($1, $2, $3, $4, $5, TRUE) RETURNING id`,
    [
      `Guest ${suffix.slice(0, 4).toUpperCase()}`,
      `guest-${suffix}@guest.code-review`,
      await unusablePasswordHash(),
      'Guest Explorer',
      `Temporary guest account. It is deleted automatically after ${GUEST_TTL_HOURS} hours.`,
    ]
  );
  const guestId = guest.rows[0].id;
  await createShowcaseCopy(guestId, await ensureParagUser());
  return guestId;
}

/** Whether a user id belongs to a guest account (false when the column doesn't exist yet). */
export async function isGuestUser(userId: string): Promise<boolean> {
  try {
    await ensureGuestSchema();
    const r = await pool.query('SELECT is_guest FROM users WHERE id = $1', [userId]);
    return Boolean(r.rows[0]?.is_guest);
  } catch {
    return false;
  }
}

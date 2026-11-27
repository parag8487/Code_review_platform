import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Reports whether the API and the database are reachable.
export async function GET() {
  let database: 'ok' | 'unreachable' = 'ok';
  try {
    await pool.query('SELECT 1');
  } catch {
    database = 'unreachable';
  }
  return NextResponse.json(
    {
      status: database === 'ok' ? 'ok' : 'degraded',
      database,
      timestamp: new Date().toISOString(),
      message: 'Code Review Platform API is running',
    },
    { status: database === 'ok' ? 200 : 503 }
  );
}

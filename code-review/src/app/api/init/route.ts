import { NextResponse } from 'next/server';
import { ensureSchema } from '@/lib/init-db';

// Creates any missing tables. Tables are also created automatically on first use.
export async function GET() {
  try {
    await ensureSchema();
    return NextResponse.json({ success: true, message: 'Database is ready' });
  } catch (error) {
    console.error('Database initialization failed:', error);
    return NextResponse.json(
      { success: false, message: 'Database initialization failed. Check the database environment variables.' },
      { status: 500 }
    );
  }
}

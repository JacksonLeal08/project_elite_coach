import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const timestamp = new Date().toISOString();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      {
        status: 'error',
        database: 'misconfigured',
        timestamp,
      },
      { status: 503 }
    );
  }

  const startedAt = Date.now();

  try {
    const client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });

    const { error } = await client
      .from('system_settings')
      .select('key', { count: 'exact', head: true })
      .like('key', 'brand_%');

    if (error) {
      console.error('Supabase health check failed:', error.message);
      return NextResponse.json(
        {
          status: 'error',
          database: 'unreachable',
          latencyMs: Date.now() - startedAt,
          timestamp,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        status: 'ok',
        database: 'connected',
        latencyMs: Date.now() - startedAt,
        timestamp,
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      }
    );
  } catch (err) {
    console.error('Unexpected error in /api/health:', err);
    return NextResponse.json(
      {
        status: 'error',
        database: 'unreachable',
        latencyMs: Date.now() - startedAt,
        timestamp,
      },
      { status: 503 }
    );
  }
}

import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

function getServerSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const chatId = typeof body?.chatId === 'string' || typeof body?.chatId === 'number'
      ? String(body.chatId).trim()
      : '';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!chatId || !message) {
      return NextResponse.json(
        { error: 'Chat ID e mensagem são obrigatórios.' },
        { status: 400 }
      );
    }

    if (message.length > 4096) {
      return NextResponse.json(
        { error: 'Mensagem excede o limite máximo de 4096 caracteres.' },
        { status: 400 }
      );
    }

    const client = getServerSupabaseClient();
    if (!client) {
      return NextResponse.json(
        { error: 'Configuração do Supabase ausente no servidor.' },
        { status: 503 }
      );
    }

    const { data: setting, error: fetchError } = await client
      .from('system_settings')
      .select('value')
      .eq('key', 'telegram_bot_token')
      .maybeSingle();

    if (fetchError || !setting?.value) {
      return NextResponse.json(
        { error: 'Token do Telegram não configurado nas Configurações.' },
        { status: 400 }
      );
    }

    const res = await fetch(`https://api.telegram.org/bot${setting.value}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
      }),
    });

    const result = await res.json();

    if (result.ok) {
      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { error: result.description || 'Falha ao enviar mensagem.' },
      { status: 400 }
    );
  } catch (err) {
    console.error('Error sending Telegram message:', err);
    return NextResponse.json(
      { error: 'Erro interno ao enviar notificação.' },
      { status: 500 }
    );
  }
}

-- ============================================================================
-- ELITE COACH CRM v2.3.0 — UPGRADE DA CENTRAL DE CHAT (IDEMPOTENTE)
-- ============================================================================
-- Adiciona colunas de gestão por conversa em public.chat_rooms:
--   • is_pinned        (fixar conversa no topo)
--   • is_muted         (silenciar notificações do aluno)
--   • is_blocked       (bloquear envio de mensagens no chat)
--   • conversation_tag (etiqueta: Prioridade, Check-in, Renovação, Atenção Médica)
--   • private_note     (anotação privada do treinador)
--
-- Seguro para rodar múltiplas vezes no Supabase SQL Editor.
-- ============================================================================

ALTER TABLE public.chat_rooms
  ADD COLUMN IF NOT EXISTS is_pinned boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_muted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_blocked boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS conversation_tag text,
  ADD COLUMN IF NOT EXISTS private_note text;

CREATE INDEX IF NOT EXISTS idx_chat_rooms_student_coach
  ON public.chat_rooms (student_id, coach_id);

NOTIFY pgrst, 'reload schema';

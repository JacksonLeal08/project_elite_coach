-- ============================================================================
-- ELITE COACH CRM v2.2 - UPGRADE DE SEGURANÇA (RLS) + STORAGE DE FOTOS WEBP
-- ============================================================================
-- Execute este script rápido no SQL Editor do Supabase para:
--   1. Restringir leitura anônima de system_settings somente a chaves brand_*
--      (protegendo telegram_bot_token e telegram_admin_chat_id).
--   2. Criar o bucket público 'student-media' para fotos otimizadas em WebP
--      (economizando até 95% do espaço do banco PostgreSQL no plano Free).
-- ============================================================================

-- 1. Proteger segredos em system_settings contra leitura anônima
DROP POLICY IF EXISTS "system_settings_anon_read" ON public.system_settings;
CREATE POLICY "system_settings_anon_read"
  ON public.system_settings FOR SELECT TO anon
  USING (key LIKE 'brand_%');

-- 2. Criar bucket student-media para fotos otimizadas (WebP)
INSERT INTO storage.buckets (id, name, public)
VALUES ('student-media', 'student-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "student_media_public_read" ON storage.objects;
CREATE POLICY "student_media_public_read"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'student-media');

DROP POLICY IF EXISTS "student_media_auth_insert" ON storage.objects;
CREATE POLICY "student_media_auth_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'student-media');

DROP POLICY IF EXISTS "student_media_auth_update" ON storage.objects;
CREATE POLICY "student_media_auth_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'student-media');

DROP POLICY IF EXISTS "student_media_auth_delete" ON storage.objects;
CREATE POLICY "student_media_auth_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'student-media');

NOTIFY pgrst, 'reload schema';

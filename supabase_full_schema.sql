-- ============================================================================
-- ELITE COACH CRM - SCHEMA COMPLETO DO BANCO DE DADOS (SUPABASE / POSTGRESQL)
-- ============================================================================
-- Script idempotente (pode ser executado com segurança em um projeto novo do
-- Supabase no SQL Editor). Inclui:
--   1. Extensões necessárias
--   2. Todas as 15 tabelas + chaves estrangeiras + índices
--   3. Trigger automático auth.users -> public.profiles
--   4. Todas as 7 funções RPC usadas pelo CRM e pelo Portal Público do Aluno
--   5. Segurança em nível de linha (RLS) e políticas de acesso
--   6. Buckets de Storage (exercise-videos e chat-attachments) + políticas
--   7. Publicação Realtime para o chat interno (chat_messages)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. EXTENSÕES
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 2. TABELAS PRINCIPAIS
-- ----------------------------------------------------------------------------

-- 2.1 Perfis da equipe (sincronizado 1:1 com auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  email text UNIQUE,
  role text NOT NULL DEFAULT 'Treinador',
  unremovable boolean NOT NULL DEFAULT false,
  avatar_url text,
  expires_at timestamptz,
  username text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.2 Configurações globais (white-label, marca e Telegram)
CREATE TABLE IF NOT EXISTS public.system_settings (
  key text PRIMARY KEY,
  value text,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.3 Alunos
CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  age integer,
  goal text DEFAULT '',
  biotype text DEFAULT 'Mesomorfo',
  status text NOT NULL DEFAULT 'Ativo',
  imc numeric(5,2),
  badges jsonb NOT NULL DEFAULT '[]'::jsonb,
  photo_url text,
  photo_front_url text,
  photo_back_url text,
  photo_side_url text,
  photo_avatar_url text,
  phone_number text,
  telegram_chat_id text,
  is_whatsapp boolean DEFAULT true,
  weight_target numeric(6,2),
  body_fat_target numeric(5,2),
  muscle_target numeric(6,2),
  freq_target integer,
  share_token text UNIQUE NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', ''),
  email text,
  birth_date date,
  street text,
  number text,
  complement text,
  neighborhood text,
  city text,
  state text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.4 Anamnese clínica (1:1 por aluno)
CREATE TABLE IF NOT EXISTS public.anamnesis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL UNIQUE REFERENCES public.students(id) ON DELETE CASCADE,
  medical_restrictions text DEFAULT '',
  flexibility_level text DEFAULT 'Médio',
  water_intake numeric(5,2) DEFAULT 2.0,
  dietary_habits text DEFAULT '',
  surgical_history text DEFAULT '',
  medications text DEFAULT '',
  cardio_condition text DEFAULT '',
  activity_level text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.5 Metas e preferências de treino do aluno (1:1 por aluno)
CREATE TABLE IF NOT EXISTS public.student_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL UNIQUE REFERENCES public.students(id) ON DELETE CASCADE,
  weight_target numeric(6,2),
  body_fat_target numeric(5,2),
  muscle_target numeric(6,2),
  freq_target integer,
  available_days text,
  duration_pref text,
  training_location text,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.6 Avaliações físicas / Inspeções de campo
CREATE TABLE IF NOT EXISTS public.field_inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  weight numeric(6,2),
  body_fat numeric(5,2),
  skeletal_muscle numeric(6,2),
  lean_mass numeric(6,2),
  height numeric(5,2),
  imc numeric(5,2),
  heart_rate integer,
  energy integer,
  sleep integer,
  feedback text,
  blood_pressure text,
  waist numeric(6,2),
  abdomen numeric(6,2),
  hips numeric(6,2),
  right_arm numeric(6,2),
  left_arm numeric(6,2),
  right_thigh numeric(6,2),
  left_thigh numeric(6,2),
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.7 Pagamentos / Mensalidades dos alunos
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL,
  due_date date NOT NULL,
  payment_date date,
  status text NOT NULL DEFAULT 'Pendente',
  plan_name text NOT NULL DEFAULT 'Mensal',
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.8 Custos / Despesas operacionais
CREATE TABLE IF NOT EXISTS public.costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  description text NOT NULL,
  amount numeric(10,2) NOT NULL,
  due_date date NOT NULL,
  payment_date date,
  status text NOT NULL DEFAULT 'Pendente',
  category text NOT NULL DEFAULT 'Outros',
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.9 Agendamentos de retorno / reavaliação
CREATE TABLE IF NOT EXISTS public.evaluation_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  scheduled_date date NOT NULL,
  scheduled_time text NOT NULL,
  status text NOT NULL DEFAULT 'Pendente',
  notes text,
  suggested_date date,
  suggested_time text,
  trainer_message text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.10 Protocolos / Fichas de treino
CREATE TABLE IF NOT EXISTS public.workout_protocols (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE,
  student_name text NOT NULL,
  objective text DEFAULT '',
  split text DEFAULT '',
  days text DEFAULT '',
  duration_weeks text DEFAULT '4',
  weight text,
  height text,
  imc text,
  clinical_notes text,
  needs text,
  workout_data jsonb NOT NULL DEFAULT '{"days":[]}'::jsonb,
  date timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  start_date text,
  end_date text,
  acknowledged boolean NOT NULL DEFAULT false,
  acknowledgment_notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.11 Check-in e progresso de treinos do aluno
CREATE TABLE IF NOT EXISTS public.student_workout_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  protocol_id uuid NOT NULL REFERENCES public.workout_protocols(id) ON DELETE CASCADE,
  workout_date date NOT NULL,
  day_name text NOT NULL,
  checked_exercises text[] NOT NULL DEFAULT '{}'::text[],
  total_exercises integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'PENDENTE',
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_student_protocol_day UNIQUE (student_id, protocol_id, workout_date, day_name)
);

-- 2.12 Biblioteca de exercícios e vídeos
CREATE TABLE IF NOT EXISTS public.exercise_library (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'Outros',
  description text,
  video_url text,
  video_file_url text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.13 Notificações internas do painel
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.14 Salas de chat (1 sala por par aluno + coach)
CREATE TABLE IF NOT EXISTS public.chat_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  coach_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating integer CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
  rating_feedback text,
  is_pinned boolean NOT NULL DEFAULT false,
  is_muted boolean NOT NULL DEFAULT false,
  is_blocked boolean NOT NULL DEFAULT false,
  conversation_tag text,
  private_note text,
  CONSTRAINT unique_student_coach UNIQUE (student_id, coach_id)
);

-- 2.15 Mensagens do chat em tempo real
-- Nota: sender_id não possui FK para profiles porque tanto coaches (profiles.id)
-- quanto alunos (students.id) enviam mensagens na mesma tabela.
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  room_id uuid NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  message text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  message_type text NOT NULL DEFAULT 'text',
  reactions jsonb NOT NULL DEFAULT '{}'::jsonb,
  reply_to_id uuid REFERENCES public.chat_messages(id) ON DELETE SET NULL,
  is_edited boolean NOT NULL DEFAULT false,
  deleted_for_everyone boolean NOT NULL DEFAULT false
);

-- ----------------------------------------------------------------------------
-- 3. ÍNDICES DE PERFORMANCE
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_students_name ON public.students(name);
CREATE INDEX IF NOT EXISTS idx_field_inspections_student_date ON public.field_inspections(student_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_payments_student_id ON public.payments(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_due_date ON public.payments(due_date DESC);
CREATE INDEX IF NOT EXISTS idx_costs_due_date ON public.costs(due_date DESC);
CREATE INDEX IF NOT EXISTS idx_evaluation_schedules_student_date ON public.evaluation_schedules(student_id, scheduled_date ASC);
CREATE INDEX IF NOT EXISTS idx_evaluation_schedules_status_date ON public.evaluation_schedules(status, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_workout_protocols_student_date ON public.workout_protocols(student_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_workout_progress_student_date ON public.student_workout_progress(student_id, workout_date ASC);
CREATE INDEX IF NOT EXISTS idx_exercise_library_name ON public.exercise_library(name);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_room_created ON public.chat_messages(room_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_unread ON public.chat_messages(room_id, read) WHERE read = false;

-- ----------------------------------------------------------------------------
-- 4. TRIGGER AUTOMÁTICO: CRIA PERFIL QUANDO UM USUÁRIO É CRIADO NO AUTH
-- ----------------------------------------------------------------------------
-- O primeiro usuário cadastrado no projeto recebe automaticamente o perfil
-- 'Desenvolvedor' (admin principal e não removível).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_first_user boolean;
  v_default_role text;
  v_username text;
BEGIN
  SELECT NOT EXISTS (SELECT 1 FROM public.profiles) INTO v_is_first_user;

  v_default_role := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'role', ''),
    CASE WHEN v_is_first_user THEN 'Desenvolvedor' ELSE 'Treinador' END
  );

  v_username := lower(split_part(COALESCE(NEW.email, ''), '@', 1));
  IF v_username <> '' AND EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = v_username) THEN
    v_username := v_username || '_' || substr(NEW.id::text, 1, 4);
  END IF;

  INSERT INTO public.profiles (id, name, email, role, unremovable, username)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'name', ''), v_username, 'Treinador'),
    NEW.email,
    v_default_role,
    v_is_first_user,
    NULLIF(v_username, '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 5. FUNÇÕES RPC (7 FUNÇÕES USADAS PELO APP E PORTAL PÚBLICO)
-- ----------------------------------------------------------------------------

-- 5.1 Sincronizar perfil órfão de auth.users por e-mail
DROP FUNCTION IF EXISTS public.sync_profile_by_email(text, text, text, timestamptz);
CREATE OR REPLACE FUNCTION public.sync_profile_by_email(
  p_email text,
  p_name text,
  p_role text,
  p_expires_at timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_username text;
BEGIN
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE lower(email) = lower(p_email)
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'E-mail não encontrado na tabela de autenticação do Supabase (auth.users).'
    );
  END IF;

  v_username := lower(split_part(p_email, '@', 1));

  INSERT INTO public.profiles (id, name, email, role, unremovable, expires_at, username)
  VALUES (v_user_id, p_name, p_email, p_role, false, p_expires_at, v_username)
  ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    expires_at = EXCLUDED.expires_at,
    username = COALESCE(public.profiles.username, EXCLUDED.username),
    updated_at = timezone('utc'::text, now());

  RETURN jsonb_build_object('success', true);
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'message', SQLERRM);
END;
$$;

-- 5.2 Buscar e-mail pelo username para login simplificado
DROP FUNCTION IF EXISTS public.get_profile_by_username(text);
CREATE OR REPLACE FUNCTION public.get_profile_by_username(p_username text)
RETURNS TABLE (email text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.email
  FROM public.profiles p
  WHERE lower(p.username) = lower(trim(p_username))
  LIMIT 1;
$$;

-- 5.3 Carregar todos os dados do Portal Público do Aluno via share_token
DROP FUNCTION IF EXISTS public.get_public_student_evolution(text);
CREATE OR REPLACE FUNCTION public.get_public_student_evolution(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student record;
  v_goals jsonb;
  v_evaluations jsonb;
  v_anamnesis jsonb;
  v_latest_workout jsonb;
  v_schedules jsonb;
  v_workout_progress jsonb;
BEGIN
  SELECT * INTO v_student
  FROM public.students
  WHERE share_token = p_token
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Link de acompanhamento inválido ou expirado.'
    );
  END IF;

  SELECT to_jsonb(g) INTO v_goals
  FROM public.student_goals g
  WHERE g.student_id = v_student.id
  LIMIT 1;

  SELECT COALESCE(jsonb_agg(to_jsonb(e) ORDER BY e.date DESC, e.created_at DESC), '[]'::jsonb)
  INTO v_evaluations
  FROM public.field_inspections e
  WHERE e.student_id = v_student.id;

  SELECT to_jsonb(a) INTO v_anamnesis
  FROM public.anamnesis a
  WHERE a.student_id = v_student.id
  LIMIT 1;

  SELECT to_jsonb(w) INTO v_latest_workout
  FROM (
    SELECT *
    FROM public.workout_protocols
    WHERE student_id = v_student.id
    ORDER BY date DESC, created_at DESC
    LIMIT 1
  ) w;

  SELECT COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.scheduled_date ASC, s.created_at DESC), '[]'::jsonb)
  INTO v_schedules
  FROM public.evaluation_schedules s
  WHERE s.student_id = v_student.id;

  SELECT COALESCE(jsonb_agg(to_jsonb(p) ORDER BY p.workout_date ASC), '[]'::jsonb)
  INTO v_workout_progress
  FROM public.student_workout_progress p
  WHERE p.student_id = v_student.id;

  RETURN jsonb_build_object(
    'success', true,
    'student', to_jsonb(v_student),
    'goals', v_goals,
    'evaluations', v_evaluations,
    'anamnesis', v_anamnesis,
    'latest_workout', v_latest_workout,
    'schedules', v_schedules,
    'workout_progress', v_workout_progress
  );
END;
$$;

-- 5.4 Aluno confirma ciência do protocolo de treino no portal público
DROP FUNCTION IF EXISTS public.acknowledge_public_protocol(text, uuid, text);
CREATE OR REPLACE FUNCTION public.acknowledge_public_protocol(
  p_token text,
  p_protocol_id uuid,
  p_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_id uuid;
  v_student_name text;
BEGIN
  SELECT id, name INTO v_student_id, v_student_name
  FROM public.students
  WHERE share_token = p_token
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Token inválido.');
  END IF;

  UPDATE public.workout_protocols
  SET
    acknowledged = true,
    acknowledgment_notes = p_notes
  WHERE id = p_protocol_id
    AND student_id = v_student_id;

  INSERT INTO public.notifications (title, message, type, read)
  VALUES (
    'Cronograma Confirmado',
    format('O aluno %s deu ciente no cronograma de treinos.', v_student_name),
    'success',
    false
  );

  RETURN jsonb_build_object('success', true);
END;
$$;

-- 5.5 Aluno responde (aceita ou recusa) sugestão de retorno
DROP FUNCTION IF EXISTS public.respond_public_schedule(text, uuid, text);
CREATE OR REPLACE FUNCTION public.respond_public_schedule(
  p_token text,
  p_schedule_id uuid,
  p_action text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_id uuid;
  v_student_name text;
BEGIN
  SELECT id, name INTO v_student_id, v_student_name
  FROM public.students
  WHERE share_token = p_token
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Token inválido.');
  END IF;

  IF p_action = 'accept' THEN
    UPDATE public.evaluation_schedules
    SET
      status = 'Confirmado',
      scheduled_date = COALESCE(suggested_date, scheduled_date),
      scheduled_time = COALESCE(suggested_time, scheduled_time),
      suggested_date = NULL,
      suggested_time = NULL,
      notes = CASE
        WHEN COALESCE(notes, '') = '' THEN '[Aluno aceitou a sugestão de nova data]'
        ELSE notes || E'\n[Aluno aceitou a sugestão de nova data]'
      END
    WHERE id = p_schedule_id
      AND student_id = v_student_id;

    INSERT INTO public.notifications (title, message, type, read)
    VALUES (
      'Retorno Confirmado pelo Aluno',
      format('O aluno %s aceitou a sugestão de retorno.', v_student_name),
      'schedule',
      false
    );
  ELSIF p_action = 'decline' THEN
    UPDATE public.evaluation_schedules
    SET status = 'Cancelado'
    WHERE id = p_schedule_id
      AND student_id = v_student_id;

    INSERT INTO public.notifications (title, message, type, read)
    VALUES (
      'Retorno Recusado pelo Aluno',
      format('O aluno %s recusou a sugestão de retorno.', v_student_name),
      'warning',
      false
    );
  ELSE
    RETURN jsonb_build_object('success', false, 'message', 'Ação inválida.');
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;

-- 5.6 Aluno salva progresso / check-in do treino do dia
DROP FUNCTION IF EXISTS public.save_public_workout_progress(text, uuid, date, text, text[], integer, text);
CREATE OR REPLACE FUNCTION public.save_public_workout_progress(
  p_token text,
  p_protocol_id uuid,
  p_workout_date date,
  p_day_name text,
  p_checked_exercises text[],
  p_total_exercises integer,
  p_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_id uuid;
  v_student_name text;
BEGIN
  SELECT id, name INTO v_student_id, v_student_name
  FROM public.students
  WHERE share_token = p_token
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Token inválido.');
  END IF;

  INSERT INTO public.student_workout_progress (
    student_id,
    protocol_id,
    workout_date,
    day_name,
    checked_exercises,
    total_exercises,
    status,
    updated_at
  )
  VALUES (
    v_student_id,
    p_protocol_id,
    p_workout_date,
    p_day_name,
    COALESCE(p_checked_exercises, '{}'::text[]),
    COALESCE(p_total_exercises, 0),
    COALESCE(p_status, 'PENDENTE'),
    timezone('utc'::text, now())
  )
  ON CONFLICT (student_id, protocol_id, workout_date, day_name)
  DO UPDATE SET
    checked_exercises = EXCLUDED.checked_exercises,
    total_exercises = EXCLUDED.total_exercises,
    status = EXCLUDED.status,
    updated_at = timezone('utc'::text, now());

  IF p_status = 'REALIZADO' THEN
    INSERT INTO public.notifications (title, message, type, read)
    VALUES (
      'Treino Concluído',
      format('O aluno %s concluiu o treino (%s).', v_student_name, p_day_name),
      'success',
      false
    );
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;

-- 5.7 Aluno solicita agendamento de avaliação de retorno
DROP FUNCTION IF EXISTS public.schedule_public_evaluation(text, date, text, text);
CREATE OR REPLACE FUNCTION public.schedule_public_evaluation(
  p_token text,
  p_scheduled_date date,
  p_scheduled_time text,
  p_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_id uuid;
  v_student_name text;
BEGIN
  SELECT id, name INTO v_student_id, v_student_name
  FROM public.students
  WHERE share_token = p_token
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Token inválido.');
  END IF;

  INSERT INTO public.evaluation_schedules (
    student_id,
    scheduled_date,
    scheduled_time,
    notes,
    status
  )
  VALUES (
    v_student_id,
    p_scheduled_date,
    p_scheduled_time,
    p_notes,
    'Pendente'
  );

  INSERT INTO public.notifications (title, message, type, read)
  VALUES (
    'Nova Solicitação de Retorno',
    format('O aluno %s solicitou agendamento de retorno para %s às %s.', v_student_name, to_char(p_scheduled_date, 'DD/MM/YYYY'), p_scheduled_time),
    'schedule',
    false
  );

  RETURN jsonb_build_object('success', true);
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'message', SQLERRM);
END;
$$;

-- Permissões de execução das RPCs
GRANT EXECUTE ON FUNCTION public.sync_profile_by_email(text, text, text, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_profile_by_username(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_student_evolution(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.acknowledge_public_protocol(text, uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.respond_public_schedule(text, uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_public_workout_progress(text, uuid, date, text, text[], integer, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.schedule_public_evaluation(text, date, text, text) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) E POLÍTICAS DE ACESSO
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anamnesis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_protocols ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_workout_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- 6.1 Tabelas restritas a usuários autenticados (coaches/admins)
-- (O portal público do aluno acessa dados de forma controlada via RPCs acima.)
DO $$
DECLARE
  t text;
  auth_only_tables text[] := ARRAY[
    'students',
    'anamnesis',
    'student_goals',
    'field_inspections',
    'payments',
    'costs',
    'evaluation_schedules',
    'workout_protocols',
    'student_workout_progress'
  ];
BEGIN
  FOREACH t IN ARRAY auth_only_tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS "authenticated_full_access_%I" ON public.%I', t, t);
    EXECUTE format(
      'CREATE POLICY "authenticated_full_access_%I" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)',
      t, t
    );
  END LOOP;
END $$;

-- 6.2 profiles (autenticados gerenciam; anon lê apenas para localizar coach do chat)
DROP POLICY IF EXISTS "profiles_authenticated_all" ON public.profiles;
CREATE POLICY "profiles_authenticated_all"
  ON public.profiles FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "profiles_anon_read_coach" ON public.profiles;
CREATE POLICY "profiles_anon_read_coach"
  ON public.profiles FOR SELECT TO anon USING (true);

-- 6.3 system_settings (autenticados editam; anon lê apenas chaves brand_* de identidade visual)
DROP POLICY IF EXISTS "system_settings_authenticated_all" ON public.system_settings;
CREATE POLICY "system_settings_authenticated_all"
  ON public.system_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "system_settings_anon_read" ON public.system_settings;
CREATE POLICY "system_settings_anon_read"
  ON public.system_settings FOR SELECT TO anon USING (key LIKE 'brand_%');

-- 6.4 exercise_library (autenticados editam; anon lê vídeos no portal do aluno)
DROP POLICY IF EXISTS "exercise_library_authenticated_all" ON public.exercise_library;
CREATE POLICY "exercise_library_authenticated_all"
  ON public.exercise_library FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "exercise_library_anon_read" ON public.exercise_library;
CREATE POLICY "exercise_library_anon_read"
  ON public.exercise_library FOR SELECT TO anon USING (true);

-- 6.5 notifications (autenticados gerenciam; anon pode consultar/inserir notificação de chat)
DROP POLICY IF EXISTS "notifications_authenticated_all" ON public.notifications;
CREATE POLICY "notifications_authenticated_all"
  ON public.notifications FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "notifications_anon_select" ON public.notifications;
CREATE POLICY "notifications_anon_select"
  ON public.notifications FOR SELECT TO anon USING (true);

DROP POLICY IF EXISTS "notifications_anon_insert" ON public.notifications;
CREATE POLICY "notifications_anon_insert"
  ON public.notifications FOR INSERT TO anon WITH CHECK (true);

-- 6.6 chat_rooms (coaches autenticados e alunos no portal público)
DROP POLICY IF EXISTS "chat_rooms_all_access" ON public.chat_rooms;
CREATE POLICY "chat_rooms_all_access"
  ON public.chat_rooms FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 6.7 chat_messages (coaches autenticados e alunos no portal público)
DROP POLICY IF EXISTS "chat_messages_all_access" ON public.chat_messages;
CREATE POLICY "chat_messages_all_access"
  ON public.chat_messages FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- ----------------------------------------------------------------------------
-- 7. STORAGE BUCKETS E POLÍTICAS
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('exercise-videos', 'exercise-videos', true),
  ('chat-attachments', 'chat-attachments', true),
  ('student-media', 'student-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- exercise-videos: leitura pública, upload/gestão por autenticados
DROP POLICY IF EXISTS "exercise_videos_public_read" ON storage.objects;
CREATE POLICY "exercise_videos_public_read"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'exercise-videos');

DROP POLICY IF EXISTS "exercise_videos_auth_write" ON storage.objects;
CREATE POLICY "exercise_videos_auth_write"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'exercise-videos');

DROP POLICY IF EXISTS "exercise_videos_auth_update" ON storage.objects;
CREATE POLICY "exercise_videos_auth_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'exercise-videos');

DROP POLICY IF EXISTS "exercise_videos_auth_delete" ON storage.objects;
CREATE POLICY "exercise_videos_auth_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'exercise-videos');

-- chat-attachments: leitura e envio por coaches e alunos do portal público
DROP POLICY IF EXISTS "chat_attachments_public_read" ON storage.objects;
CREATE POLICY "chat_attachments_public_read"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'chat-attachments');

DROP POLICY IF EXISTS "chat_attachments_public_insert" ON storage.objects;
CREATE POLICY "chat_attachments_public_insert"
  ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'chat-attachments');

-- student-media: fotos otimizadas (WebP) de alunos, postura, avatares e logo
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

-- ----------------------------------------------------------------------------
-- 8. REALTIME (CHAT INTERNO)
-- ----------------------------------------------------------------------------
ALTER TABLE public.chat_messages REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'chat_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
  END IF;
END $$;

-- Permissões de schema e tabelas para a API do Supabase (PostgREST)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT SELECT ON public.profiles, public.system_settings, public.exercise_library, public.notifications TO anon;
GRANT INSERT ON public.notifications TO anon;
GRANT ALL ON public.chat_rooms, public.chat_messages TO anon;

-- ----------------------------------------------------------------------------
-- 9. CATÁLOGO INICIAL DA BIBLIOTECA DE EXERCÍCIOS (27 EXERCÍCIOS / 9 MODALIDADES)
-- ----------------------------------------------------------------------------
INSERT INTO public.exercise_library (name, category, description)
SELECT v.name, v.category, v.description
FROM (VALUES
  ('Agachamento Livre', 'Pernas', 'Pés afastados na largura dos ombros, tronco firme e descida controlada mantendo os joelhos alinhados com a ponta dos pés.'),
  ('Leg Press 45°', 'Pernas', 'Apoie lombar e quadril totalmente no banco. Desça a plataforma de forma controlada sem tirar o quadril do encosto.'),
  ('Cadeira Extensora', 'Pernas', 'Ajuste o eixo do aparelho ao alinhamento do joelho. Estenda completamente com contração de 1 segundo no topo.'),
  ('Elevação Pélvica na Barra', 'Glúteo', 'Apoie a região inferior das escápulas no banco e eleve o quadril contraindo fortemente os glúteos no topo.'),
  ('Agachamento Búlgaro', 'Glúteo', 'Pé de trás apoiado no banco e tronco levemente inclinado à frente para maior ênfase em glúteos.'),
  ('Cadeira Abdutora', 'Glúteo', 'Mantenha o tronco estável, abra os joelhos controlando a fase excêntrica e evite impulsos com a lombar.'),
  ('Supino Reto com Barra', 'Peito', 'Escápulas retraídas e pés firmes no chão. Desça a barra na linha média do peitoral com cotovelos em torno de 45°.'),
  ('Supino Inclinado com Halteres', 'Peito', 'Banco entre 30° e 45°. Desça os halteres alongando bem a porção superior do peitoral e suba convergindo suavemente.'),
  ('Crucifixo na Polia (Crossover)', 'Peito', 'Mantenha leve semiflexão fixa nos cotovelos, feche os braços à frente do peito e controle o retorno.'),
  ('Puxada Aberta Frontal', 'Costas', 'Inicie deprimindo as escápulas e puxando os cotovelos em direção às costelas até a barra chegar próximo à clavícula.'),
  ('Remada Curvada Pronada', 'Costas', 'Coluna neutra e abdômen contraído. Puxe a barra em direção ao umbigo espremendo as escápulas.'),
  ('Remada Baixa Triângulo', 'Costas', 'Tronco ereto sem balançar. Puxe o triângulo até o abdômen aproximando as escápulas e alongue no retorno.'),
  ('Desenvolvimento Militar com Halteres', 'Ombros', 'Core ativado e cotovelos levemente à frente do tronco. Empurre os halteres acima da cabeça sem arquear a lombar.'),
  ('Elevação Lateral com Halteres', 'Ombros', 'Eleve lateralmente até a altura dos ombros conduzindo o movimento pelos cotovelos com descida lenta.'),
  ('Crucifixo Inverso na Máquina', 'Ombros', 'Peito apoiado no encosto, abra os braços focando no deltoide posterior sem encolher os trapézios.'),
  ('Rosca Direta Barra W', 'Braços', 'Cotovelos estabilizados ao lado do corpo. Flexione a barra até a contração máxima do bíceps e controle a descida.'),
  ('Tríceps Corda na Polia', 'Braços', 'Cotovelos fixos junto ao tronco. Estenda completamente os antebraços afastando as pontas da corda no final.'),
  ('Rosca Martelo com Halteres', 'Braços', 'Pegada neutra (palmas voltadas uma para a outra), trabalhando bíceps braquial e braquiorradial sem balanço.'),
  ('Prancha Isométrica', 'Abdômen', 'Antebraços apoiados, glúteos e abdômen firmes mantendo cabeça, tronco e quadril em linha reta.'),
  ('Abdominal Supra na Polia (Crunch)', 'Abdômen', 'Ajoelhado com corda atrás da cabeça, flexione a coluna torácica levando as costelas em direção ao quadril.'),
  ('Elevação de Pernas Suspenso', 'Abdômen', 'Evite balanço do corpo; eleve os joelhos ou pernas estendidas realizando leve retroversão pélvica no topo.'),
  ('Esteira Inclinada (Zona 2)', 'Cardio', 'Caminhada constante com inclinação moderada (6% a 10%) mantendo frequência cardíaca aeróbica estável.'),
  ('Bicicleta Ergométrica HIIT', 'Cardio', 'Alterne tiros de alta intensidade (30s) com recuperação ativa leve (60s a 90s) conforme prescrição.'),
  ('Remo Ergômetro', 'Cardio', 'Empurre primeiro com as pernas, incline levemente o tronco e finalize puxando o cabo ao esterno.'),
  ('Mobilidade de Quadril 90/90', 'Outros', 'Sentado com ambos os joelhos a 90°, alterne a rotação interna e externa do quadril mantendo a coluna alongada.'),
  ('Alongamento Torácico em Rotação', 'Outros', 'Em quatro apoios ou decúbito lateral, rotacione o tronco acompanhando a mão com o olhar.'),
  ('Liberação Miofascial com Rolo', 'Outros', 'Deslize lentamente o rolo de espuma sobre quadríceps, glúteos e dorsais por 45 a 60 segundos por grupo muscular.')
) AS v(name, category, description)
WHERE NOT EXISTS (
  SELECT 1 FROM public.exercise_library e WHERE lower(e.name) = lower(v.name)
);

-- Força atualização do cache da API do Supabase
NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- FIM DO SCRIPT - ELITE COACH CRM
-- ============================================================================

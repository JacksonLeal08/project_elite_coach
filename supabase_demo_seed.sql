-- ============================================================================
-- ELITE COACH CRM - SCRIPT OPCIONAL DE DADOS DE DEMONSTRAÇÃO ([DEMO])
-- ============================================================================
-- Dica: Você também pode carregar ou limpar esses mesmos dados com 1 clique
-- diretamente em: Configurações -> Ambiente de Demonstração!
-- Todos os registros criados recebem a tag [DEMO] para remoção segura.
-- ============================================================================

DO $$
DECLARE
  v_lucas uuid;
  v_mariana uuid;
  v_rafael uuid;
  v_camila uuid;
  v_prot_lucas uuid;
  v_prot_mariana uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.students WHERE name ILIKE '%[DEMO]%') THEN
    RAISE NOTICE 'Dados [DEMO] já existem no banco. Nada foi duplicado.';
    RETURN;
  END IF;

  INSERT INTO public.students (name, age, goal, biotype, status, imc, badges, email, phone_number, city, state, is_whatsapp)
  VALUES ('Lucas Ferreira [DEMO]', 29, 'Hipertrofia', 'Mesomorfo', 'Ativo', 24.4, '[{"name":"Foco Total","icon":"🎯"}]'::jsonb, 'lucas.demo@elitecoach.app', '5511999990001', 'São Paulo', 'SP', true)
  RETURNING id INTO v_lucas;

  INSERT INTO public.students (name, age, goal, biotype, status, imc, badges, email, phone_number, city, state, is_whatsapp)
  VALUES ('Mariana Costa [DEMO]', 33, 'Definição Corporal', 'Endomorfo', 'Ativo', 22.8, '[{"name":"Evolução Rápida","icon":"🚀"}]'::jsonb, 'mariana.demo@elitecoach.app', '5511999990002', 'Curitiba', 'PR', true)
  RETURNING id INTO v_mariana;

  INSERT INTO public.students (name, age, goal, biotype, status, imc, badges, email, phone_number, city, state, is_whatsapp)
  VALUES ('Rafael Almeida [DEMO]', 37, 'Recomposição', 'Mesomorfo', 'Ativo', 26.1, '[{"name":"Constância","icon":"🔥"}]'::jsonb, 'rafael.demo@elitecoach.app', '5511999990003', 'Belo Horizonte', 'MG', true)
  RETURNING id INTO v_rafael;

  INSERT INTO public.students (name, age, goal, biotype, status, imc, badges, email, phone_number, city, state, is_whatsapp)
  VALUES ('Camila Rocha [DEMO]', 26, 'Resistência', 'Ectomorfo', 'Ativo', 20.6, '[{"name":"Nova Aluna","icon":"⭐"}]'::jsonb, 'camila.demo@elitecoach.app', '5511999990004', 'Florianópolis', 'SC', true)
  RETURNING id INTO v_camila;

  INSERT INTO public.anamnesis (student_id, medical_restrictions, flexibility_level, water_intake, dietary_habits, surgical_history, medications, cardio_condition, activity_level)
  VALUES
    (v_lucas, 'Sem restrições médicas.', 'Médio', 3.2, 'Dieta hipercalórica controlada.', 'Nenhuma.', 'Creatina 5g/dia.', 'Excelente', 'Muito Ativo'),
    (v_mariana, 'Condromalácia patelar grau I no joelho direito.', 'Alto', 2.5, 'Déficit calórico moderado.', 'Nenhuma.', 'Nenhum.', 'Bom', 'Moderadamente Ativo'),
    (v_rafael, 'Lombalgia leve ocasional.', 'Baixo', 2.2, 'Reeducação alimentar.', 'Nenhuma.', 'Nenhum.', 'Regular', 'Levemente Ativo'),
    (v_camila, 'Sem restrições.', 'Alto', 2.8, 'Alimentação balanceada para corrida.', 'Nenhuma.', 'Nenhum.', 'Excelente', 'Muito Ativo');

  INSERT INTO public.student_goals (student_id, weight_target, body_fat_target, muscle_target, freq_target, available_days, duration_pref, training_location)
  VALUES
    (v_lucas, 84, 11, 43, 5, 'Seg,Ter,Qua,Qui,Sex', '60 min', 'Academia'),
    (v_mariana, 58, 19, 27, 4, 'Seg,Ter,Qui,Sex', '50 min', 'Academia'),
    (v_rafael, 80, 15, 38, 3, 'Seg,Qua,Sex', '60 min', 'Academia'),
    (v_camila, 56, 18, 26, 4, 'Seg,Qua,Sex,Sáb', '45 min', 'Academia + Corrida');

  INSERT INTO public.field_inspections (student_id, date, weight, body_fat, skeletal_muscle, lean_mass, height, imc, heart_rate, energy, sleep, blood_pressure, waist, feedback)
  VALUES
    (v_lucas, CURRENT_DATE - 30, 78.5, 14.2, 39.2, 67.3, 1.79, 24.5, 62, 8, 8, '120/80', 82, 'Início do protocolo.'),
    (v_lucas, CURRENT_DATE - 3, 80.2, 12.8, 40.9, 69.9, 1.79, 25.0, 58, 9, 8, '118/78', 80, 'Excelente ganho de massa magra.'),
    (v_mariana, CURRENT_DATE - 28, 63.4, 24.5, 25.4, 47.9, 1.65, 23.3, 68, 7, 7, '115/75', 73, 'Avaliação inicial.'),
    (v_mariana, CURRENT_DATE - 2, 60.8, 21.8, 26.2, 47.5, 1.65, 22.3, 64, 9, 8, '112/74', 69, 'Redução de 4cm de cintura.');

  INSERT INTO public.workout_protocols (student_id, student_name, objective, split, days, duration_weeks, weight, height, imc, clinical_notes, workout_data, start_date, end_date, acknowledged)
  VALUES (
    v_lucas, 'Lucas Ferreira [DEMO]', 'Hipertrofia', 'ABC', '3', '4', '80.2', '1.79', '25.0',
    'Progressão linear controlada.',
    '{"days":[{"dayName":"TREINO A - Peito e Tríceps","exercises":[{"name":"Supino Inclinado Halteres","sets":"4","reps":"8-10","rest":"90s"},{"name":"Tríceps Corda","sets":"3","reps":"12","rest":"60s"}]},{"dayName":"TREINO B - Costas e Bíceps","exercises":[{"name":"Puxada Aberta","sets":"4","reps":"10","rest":"90s"},{"name":"Rosca Direta","sets":"3","reps":"10-12","rest":"60s"}]}]}'::jsonb,
    (CURRENT_DATE - 10)::text, (CURRENT_DATE + 18)::text, true
  ) RETURNING id INTO v_prot_lucas;

  INSERT INTO public.workout_protocols (student_id, student_name, objective, split, days, duration_weeks, weight, height, imc, clinical_notes, workout_data, start_date, end_date, acknowledged)
  VALUES (
    v_mariana, 'Mariana Costa [DEMO]', 'Definição Corporal', 'AB', '2', '4', '60.8', '1.65', '22.3',
    'Clinical Guard: amplitude protegida para joelho direito.',
    '{"days":[{"dayName":"TREINO A - Inferiores & Core","exercises":[{"name":"Elevação Pélvica","sets":"4","reps":"12","rest":"75s"},{"name":"Prancha Isométrica","sets":"3","reps":"45s","rest":"45s"}]}]}'::jsonb,
    (CURRENT_DATE - 8)::text, (CURRENT_DATE + 20)::text, true
  ) RETURNING id INTO v_prot_mariana;

  INSERT INTO public.payments (student_id, amount, due_date, payment_date, status, plan_name)
  VALUES
    (v_lucas, 450, CURRENT_DATE - 5, CURRENT_DATE - 5, 'Pago', 'Mensal Premium'),
    (v_mariana, 450, CURRENT_DATE - 2, CURRENT_DATE - 2, 'Pago', 'Mensal Premium'),
    (v_camila, 390, CURRENT_DATE - 1, CURRENT_DATE - 1, 'Pago', 'Trimestral'),
    (v_rafael, 390, CURRENT_DATE + 4, NULL, 'Pendente', 'Mensal');

  INSERT INTO public.costs (description, amount, due_date, payment_date, status, category)
  VALUES
    ('Software & Infraestrutura [DEMO]', 180, CURRENT_DATE - 3, CURRENT_DATE - 3, 'Pago', 'Serviços'),
    ('Anúncios Instagram [DEMO]', 320, CURRENT_DATE + 6, NULL, 'Pendente', 'Marketing');
END $$;

-- Para limpar depois via SQL:
-- DELETE FROM public.students WHERE name ILIKE '%[DEMO]%';
-- DELETE FROM public.costs WHERE description ILIKE '%[DEMO]%';
-- DELETE FROM public.notifications WHERE title ILIKE '%[DEMO]%';

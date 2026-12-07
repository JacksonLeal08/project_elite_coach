import { supabase } from './supabase';
import { seedDefaultExerciseLibrary } from './exerciseCatalog';

export interface DemoCounts {
  students: number;
  protocols: number;
  inspections: number;
  finance: number;
}

const DEMO_TAG = '[DEMO]';

function getDateOffset(daysOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().split('T')[0];
}

export async function getDemoCounts(): Promise<DemoCounts> {
  const { data: demoStudents } = await supabase
    .from('students')
    .select('id')
    .ilike('name', `%${DEMO_TAG}%`);

  const studentIds = (demoStudents || []).map((s: any) => s.id);

  let protocols = 0;
  let inspections = 0;
  let paymentsCount = 0;

  if (studentIds.length > 0) {
    const [protRes, inspRes, payRes] = await Promise.all([
      supabase.from('workout_protocols').select('id', { count: 'exact', head: true }).in('student_id', studentIds),
      supabase.from('field_inspections').select('id', { count: 'exact', head: true }).in('student_id', studentIds),
      supabase.from('payments').select('id', { count: 'exact', head: true }).in('student_id', studentIds),
    ]);
    protocols = protRes.count || 0;
    inspections = inspRes.count || 0;
    paymentsCount = payRes.count || 0;
  }

  const { count: costsCount } = await supabase
    .from('costs')
    .select('id', { count: 'exact', head: true })
    .ilike('description', `%${DEMO_TAG}%`);

  return {
    students: studentIds.length,
    protocols,
    inspections,
    finance: paymentsCount + (costsCount || 0),
  };
}

export async function seedDemoData(): Promise<{ success: boolean; message: string; counts?: DemoCounts }> {
  try {
    const existing = await getDemoCounts();
    if (existing.students > 0) {
      return {
        success: false,
        message: 'Os dados de demonstração já estão carregados. Limpe-os antes de carregar novamente.',
        counts: existing,
      };
    }

    // 1. Insert 4 realistic demo students
    const studentsPayload = [
      {
        name: `Lucas Ferreira ${DEMO_TAG}`,
        age: 29,
        goal: 'Hipertrofia',
        biotype: 'Mesomorfo',
        status: 'Ativo',
        imc: 24.4,
        badges: [{ name: 'Foco Total', icon: '🎯' }, { name: 'Assiduidade Elite', icon: '🏆' }],
        email: 'lucas.demo@elitecoach.app',
        phone_number: '5511999990001',
        city: 'São Paulo',
        state: 'SP',
        is_whatsapp: true,
      },
      {
        name: `Mariana Costa ${DEMO_TAG}`,
        age: 33,
        goal: 'Definição Corporal',
        biotype: 'Endomorfo',
        status: 'Ativo',
        imc: 22.8,
        badges: [{ name: 'Evolução Rápida', icon: '🚀' }],
        email: 'mariana.demo@elitecoach.app',
        phone_number: '5511999990002',
        city: 'Curitiba',
        state: 'PR',
        is_whatsapp: true,
      },
      {
        name: `Rafael Almeida ${DEMO_TAG}`,
        age: 37,
        goal: 'Recomposição',
        biotype: 'Mesomorfo',
        status: 'Ativo',
        imc: 26.1,
        badges: [{ name: 'Constância', icon: '🔥' }],
        email: 'rafael.demo@elitecoach.app',
        phone_number: '5511999990003',
        city: 'Belo Horizonte',
        state: 'MG',
        is_whatsapp: true,
      },
      {
        name: `Camila Rocha ${DEMO_TAG}`,
        age: 26,
        goal: 'Resistência',
        biotype: 'Ectomorfo',
        status: 'Ativo',
        imc: 20.6,
        badges: [{ name: 'Nova Aluna', icon: '⭐' }],
        email: 'camila.demo@elitecoach.app',
        phone_number: '5511999990004',
        city: 'Florianópolis',
        state: 'SC',
        is_whatsapp: true,
      },
    ];

    const { data: insertedStudents, error: studError } = await supabase
      .from('students')
      .insert(studentsPayload)
      .select('id, name');

    if (studError || !insertedStudents || insertedStudents.length === 0) {
      throw new Error(studError?.message || 'Não foi possível inserir os alunos de demonstração.');
    }

    const [lucas, mariana, rafael, camila] = insertedStudents;

    // 2. Anamnesis
    await supabase.from('anamnesis').insert([
      {
        student_id: lucas.id,
        medical_restrictions: 'Sem restrições médicas.',
        flexibility_level: 'Médio',
        water_intake: 3.2,
        dietary_habits: 'Dieta hipercalórica controlada (5 refeições/dia).',
        surgical_history: 'Nenhuma.',
        medications: 'Creatina 5g/dia.',
        cardio_condition: 'Excelente',
        activity_level: 'Muito Ativo',
      },
      {
        student_id: mariana.id,
        medical_restrictions: 'Condromalácia patelar grau I no joelho direito.',
        flexibility_level: 'Alto',
        water_intake: 2.5,
        dietary_habits: 'Déficit calórico moderado com foco proteico.',
        surgical_history: 'Nenhuma.',
        medications: 'Nenhum.',
        cardio_condition: 'Bom',
        activity_level: 'Moderadamente Ativo',
      },
      {
        student_id: rafael.id,
        medical_restrictions: 'Lombalgia leve ocasional em exercícios de carga axial.',
        flexibility_level: 'Baixo',
        water_intake: 2.2,
        dietary_habits: 'Reeducação alimentar em andamento.',
        surgical_history: 'Nenhuma.',
        medications: 'Nenhum.',
        cardio_condition: 'Regular',
        activity_level: 'Levemente Ativo',
      },
      {
        student_id: camila.id,
        medical_restrictions: 'Sem restrições.',
        flexibility_level: 'Alto',
        water_intake: 2.8,
        dietary_habits: 'Alimentação balanceada para corrida 10km.',
        surgical_history: 'Nenhuma.',
        medications: 'Nenhum.',
        cardio_condition: 'Excelente',
        activity_level: 'Muito Ativo',
      },
    ]);

    // 3. Student Goals
    await supabase.from('student_goals').insert([
      {
        student_id: lucas.id,
        weight_target: 84,
        body_fat_target: 11,
        muscle_target: 43,
        freq_target: 5,
        available_days: 'Seg,Ter,Qua,Qui,Sex',
        duration_pref: '60 min',
        training_location: 'Academia',
      },
      {
        student_id: mariana.id,
        weight_target: 58,
        body_fat_target: 19,
        muscle_target: 27,
        freq_target: 4,
        available_days: 'Seg,Ter,Qui,Sex',
        duration_pref: '50 min',
        training_location: 'Academia',
      },
      {
        student_id: rafael.id,
        weight_target: 80,
        body_fat_target: 15,
        muscle_target: 38,
        freq_target: 3,
        available_days: 'Seg,Qua,Sex',
        duration_pref: '60 min',
        training_location: 'Academia',
      },
      {
        student_id: camila.id,
        weight_target: 56,
        body_fat_target: 18,
        muscle_target: 26,
        freq_target: 4,
        available_days: 'Seg,Qua,Sex,Sáb',
        duration_pref: '45 min',
        training_location: 'Academia + Corrida',
      },
    ]);

    // 4. Field Inspections (2 dates per student for evolution charts)
    await supabase.from('field_inspections').insert([
      { student_id: lucas.id, date: getDateOffset(-35), weight: 78.5, body_fat: 14.2, skeletal_muscle: 39.2, lean_mass: 67.3, height: 1.79, imc: 24.5, heart_rate: 62, energy: 8, sleep: 8, blood_pressure: '120/80', waist: 82, feedback: 'Início do protocolo de hipertrofia.' },
      { student_id: lucas.id, date: getDateOffset(-5), weight: 80.2, body_fat: 12.8, skeletal_muscle: 40.9, lean_mass: 69.9, height: 1.79, imc: 25.0, heart_rate: 58, energy: 9, sleep: 8, blood_pressure: '118/78', waist: 80, feedback: 'Excelente ganho de massa magra e redução de gordura.' },
      { student_id: mariana.id, date: getDateOffset(-30), weight: 63.4, body_fat: 24.5, skeletal_muscle: 25.4, lean_mass: 47.9, height: 1.65, imc: 23.3, heart_rate: 68, energy: 7, sleep: 7, blood_pressure: '115/75', waist: 73, feedback: 'Foco em fortalecimento de quadríceps sem impacto.' },
      { student_id: mariana.id, date: getDateOffset(-3), weight: 60.8, body_fat: 21.8, skeletal_muscle: 26.2, lean_mass: 47.5, height: 1.65, imc: 22.3, heart_rate: 64, energy: 9, sleep: 8, blood_pressure: '112/74', waist: 69, feedback: 'Redução de 4cm de cintura e zero dor no joelho.' },
      { student_id: rafael.id, date: getDateOffset(-28), weight: 87.0, body_fat: 22.1, skeletal_muscle: 35.8, lean_mass: 67.8, height: 1.81, imc: 26.6, heart_rate: 72, energy: 6, sleep: 6, blood_pressure: '126/82', waist: 91, feedback: 'Adaptação postural e mobilidade lombar.' },
      { student_id: rafael.id, date: getDateOffset(-4), weight: 84.5, body_fat: 19.6, skeletal_muscle: 36.5, lean_mass: 67.9, height: 1.81, imc: 25.8, heart_rate: 67, energy: 8, sleep: 7, blood_pressure: '120/80', waist: 87, feedback: 'Ótima resposta metabólica e disposição no dia a dia.' },
      { student_id: camila.id, date: getDateOffset(-20), weight: 55.2, body_fat: 19.5, skeletal_muscle: 24.8, lean_mass: 44.4, height: 1.64, imc: 20.5, heart_rate: 56, energy: 9, sleep: 8, blood_pressure: '110/70', waist: 65, feedback: 'Base de força para prova de 10km.' },
      { student_id: camila.id, date: getDateOffset(-2), weight: 55.6, body_fat: 18.7, skeletal_muscle: 25.4, lean_mass: 45.2, height: 1.64, imc: 20.7, heart_rate: 54, energy: 9, sleep: 9, blood_pressure: '110/70', waist: 64, feedback: 'Melhora significativa de potência muscular.' },
    ]);

    // 5. Workout Protocols
    const { data: insertedProtocols } = await supabase
      .from('workout_protocols')
      .insert([
        {
          student_id: lucas.id,
          student_name: lucas.name,
          objective: 'Hipertrofia',
          split: 'ABC',
          days: '3',
          duration_weeks: '4',
          weight: '80.2',
          height: '1.79',
          imc: '25.0',
          clinical_notes: 'Progressão linear de carga com foco em técnica controlada.',
          workout_data: {
            days: [
              {
                dayName: 'TREINO A - Peito, Ombros e Tríceps',
                exercises: [
                  { name: 'Supino Inclinado com Halteres', sets: '4', reps: '8-10', rest: '90s', notes: 'Cadência controlada' },
                  { name: 'Desenvolvimento Militar', sets: '4', reps: '10', rest: '90s' },
                  { name: 'Tríceps Corda na Polia', sets: '3', reps: '12-15', rest: '60s' },
                ],
              },
              {
                dayName: 'TREINO B - Costas e Bíceps',
                exercises: [
                  { name: 'Puxada Aberta Frontal', sets: '4', reps: '10', rest: '90s' },
                  { name: 'Remada Curvada Pronada', sets: '4', reps: '8-10', rest: '90s' },
                  { name: 'Rosca Direta Barra W', sets: '3', reps: '10-12', rest: '60s' },
                ],
              },
              {
                dayName: 'TREINO C - Membros Inferiores',
                exercises: [
                  { name: 'Agachamento Livre', sets: '4', reps: '8', rest: '120s' },
                  { name: 'Leg Press 45°', sets: '4', reps: '10-12', rest: '90s' },
                  { name: 'Mesa Flexora', sets: '4', reps: '12', rest: '60s' },
                ],
              },
            ],
          },
          start_date: getDateOffset(-14),
          end_date: getDateOffset(14),
          acknowledged: true,
          acknowledgment_notes: 'Treino recebido e entendido!',
        },
        {
          student_id: mariana.id,
          student_name: mariana.name,
          objective: 'Definição Corporal',
          split: 'AB',
          days: '2',
          duration_weeks: '4',
          weight: '60.8',
          height: '1.65',
          imc: '22.3',
          clinical_notes: 'Clinical Guard: amplitude segura de joelho (evitar flexão profunda sob alta carga).',
          workout_data: {
            days: [
              {
                dayName: 'TREINO A - Inferiores & Core',
                exercises: [
                  { name: 'Elevação Pélvica na Barra', sets: '4', reps: '12', rest: '75s' },
                  { name: 'Cadeira Extensora Isométrica', sets: '3', reps: '15', rest: '60s', notes: 'Amplitude protegida' },
                  { name: 'Prancha Isométrica', sets: '3', reps: '45s', rest: '45s' },
                ],
              },
              {
                dayName: 'TREINO B - Superiores & Metabólico',
                exercises: [
                  { name: 'Remada Baixa Triângulo', sets: '4', reps: '12', rest: '60s' },
                  { name: 'Elevação Lateral Halteres', sets: '3', reps: '15', rest: '45s' },
                  { name: 'Esteira Inclinada Z2', sets: '1', reps: '20 min', rest: '-' },
                ],
              },
            ],
          },
          start_date: getDateOffset(-10),
          end_date: getDateOffset(18),
          acknowledged: true,
        },
        {
          student_id: rafael.id,
          student_name: rafael.name,
          objective: 'Recomposição',
          split: 'Full Body',
          days: '3',
          duration_weeks: '4',
          weight: '84.5',
          height: '1.81',
          imc: '25.8',
          clinical_notes: 'Clinical Guard: priorizar máquinas com apoio lombar e fortalecimento de core.',
          workout_data: {
            days: [
              {
                dayName: 'TREINO FULL BODY A',
                exercises: [
                  { name: 'Supino Máquina', sets: '3', reps: '12', rest: '60s' },
                  { name: 'Remada Máquina com Apoio Peitoral', sets: '3', reps: '12', rest: '60s' },
                  { name: 'Leg Press Horizontal', sets: '3', reps: '12', rest: '75s' },
                ],
              },
            ],
          },
          start_date: getDateOffset(-7),
          end_date: getDateOffset(21),
          acknowledged: false,
        },
      ])
      .select('id, student_id');

    // 6. Workout Progress (feeds Arena Elite Ranking immediately)
    if (insertedProtocols && insertedProtocols.length > 0) {
      const lucasProt = insertedProtocols.find((p: any) => p.student_id === lucas.id);
      const marianaProt = insertedProtocols.find((p: any) => p.student_id === mariana.id);
      const rafaelProt = insertedProtocols.find((p: any) => p.student_id === rafael.id);

      const progressRows: any[] = [];
      if (lucasProt) {
        for (let d = 1; d <= 10; d++) {
          progressRows.push({
            student_id: lucas.id,
            protocol_id: lucasProt.id,
            workout_date: getDateOffset(-d),
            day_name: d % 3 === 0 ? 'TREINO C - Membros Inferiores' : d % 2 === 0 ? 'TREINO B - Costas e Bíceps' : 'TREINO A - Peito, Ombros e Tríceps',
            checked_exercises: ['Exercício 1', 'Exercício 2', 'Exercício 3'],
            total_exercises: 3,
            status: 'REALIZADO',
          });
        }
      }
      if (marianaProt) {
        for (let d = 1; d <= 7; d++) {
          progressRows.push({
            student_id: mariana.id,
            protocol_id: marianaProt.id,
            workout_date: getDateOffset(-d),
            day_name: d % 2 === 0 ? 'TREINO B - Superiores & Metabólico' : 'TREINO A - Inferiores & Core',
            checked_exercises: ['Exercício 1', 'Exercício 2', 'Exercício 3'],
            total_exercises: 3,
            status: 'REALIZADO',
          });
        }
      }
      if (rafaelProt) {
        for (let d = 1; d <= 5; d++) {
          progressRows.push({
            student_id: rafael.id,
            protocol_id: rafaelProt.id,
            workout_date: getDateOffset(-d * 2),
            day_name: 'TREINO FULL BODY A',
            checked_exercises: ['Supino Máquina', 'Remada Máquina com Apoio Peitoral', 'Leg Press Horizontal'],
            total_exercises: 3,
            status: 'REALIZADO',
          });
        }
      }
      if (progressRows.length > 0) {
        await supabase.from('student_workout_progress').insert(progressRows);
      }
    }

    // 7. Schedules
    await supabase.from('evaluation_schedules').insert([
      {
        student_id: mariana.id,
        scheduled_date: getDateOffset(5),
        scheduled_time: '15:00',
        status: 'Pendente',
        notes: 'Solicitação de reavaliação mensal [DEMO]',
      },
      {
        student_id: lucas.id,
        scheduled_date: getDateOffset(8),
        scheduled_time: '10:30',
        status: 'Confirmado',
        notes: 'Avaliação de dobra cutânea e ajuste de carga [DEMO]',
      },
    ]);

    // 8. Payments & Operational Costs (feeds Dashboard + Financeiro)
    await supabase.from('payments').insert([
      { student_id: lucas.id, amount: 450, due_date: getDateOffset(-5), payment_date: getDateOffset(-5), status: 'Pago', plan_name: 'Mensal Premium' },
      { student_id: mariana.id, amount: 450, due_date: getDateOffset(-2), payment_date: getDateOffset(-2), status: 'Pago', plan_name: 'Mensal Premium' },
      { student_id: camila.id, amount: 390, due_date: getDateOffset(-1), payment_date: getDateOffset(-1), status: 'Pago', plan_name: 'Trimestral' },
      { student_id: rafael.id, amount: 390, due_date: getDateOffset(4), payment_date: null, status: 'Pendente', plan_name: 'Mensal' },
    ]);

    await supabase.from('costs').insert([
      { description: `Software & Infraestrutura ${DEMO_TAG}`, amount: 180, due_date: getDateOffset(-3), payment_date: getDateOffset(-3), status: 'Pago', category: 'Serviços' },
      { description: `Anúncios Instagram ${DEMO_TAG}`, amount: 320, due_date: getDateOffset(6), payment_date: null, status: 'Pendente', category: 'Marketing' },
    ]);

    // 9. Guarantee starter exercise library across all 9 modalities
    await seedDefaultExerciseLibrary();

    // 10. Welcome Demo Notification
    await supabase.from('notifications').insert([
      {
        title: `Ambiente Demo Ativado ${DEMO_TAG}`,
        message: '4 alunos, protocolos, avaliações, assiduidade e faturas de exemplo foram carregados.',
        type: 'success',
        read: false,
      },
    ]);

    const counts = await getDemoCounts();
    return {
      success: true,
      message: 'Pacote de demonstração carregado com sucesso! Confira o Dashboard, Alunos, Protocolos e Financeiro.',
      counts,
    };
  } catch (err: any) {
    console.error('Error seeding demo data:', err);
    return {
      success: false,
      message: err?.message || 'Erro inesperado ao carregar os dados de demonstração.',
    };
  }
}

export async function clearDemoData(): Promise<{ success: boolean; message: string; counts: DemoCounts }> {
  try {
    // Deleting [DEMO] students cascades to anamnesis, goals, inspections, protocols, progress, schedules, payments, chat
    await supabase.from('students').delete().ilike('name', `%${DEMO_TAG}%`);
    await supabase.from('costs').delete().ilike('description', `%${DEMO_TAG}%`);
    await supabase.from('notifications').delete().ilike('title', `%${DEMO_TAG}%`);

    const counts = await getDemoCounts();
    return {
      success: true,
      message: 'Todos os registros [DEMO] foram removidos com segurança. Seus dados reais permanecem intactos.',
      counts,
    };
  } catch (err: any) {
    console.error('Error clearing demo data:', err);
    const counts = await getDemoCounts();
    return {
      success: false,
      message: err?.message || 'Erro ao limpar dados de demonstração.',
      counts,
    };
  }
}

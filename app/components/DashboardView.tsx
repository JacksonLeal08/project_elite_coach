import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, History } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { User } from '../types';
import { MOCK_PROGRESSION } from '../mocks';
import { supabase } from '../utils/supabase';
import { useTheme } from '../contexts/ThemeContext';

interface DashboardViewProps {
  currentUser: User | null;
}

export default function DashboardView({ currentUser }: DashboardViewProps) {
  const { theme } = useTheme();
  const [goal, setGoal] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('elite_coach_goal') || '10000';
    }
    return '10000';
  });

  const [toast, setToast] = useState<{ show: boolean; message: string }>({ show: false, message: '' });
  const toastTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const triggerToast = (val: string) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    
    const userName = currentUser?.name || 'Treinador';
    setToast({
      show: true,
      message: `Olá, ${userName}! O valor da meta mensal foi atualizado para R$ ${parseFloat(val || '0').toLocaleString()} com sucesso.`
    });

    toastTimeoutRef.current = setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 4000);
  };

  const [loading, setLoading] = useState<boolean>(true);
  const [stats, setStats] = useState({
    activeStudents: 0,
    totalStudents: 0,
    protocolsMonth: 0,
    currentRevenue: 0,
    defaultingRate: 0
  });
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [chartTab, setChartTab] = useState<'loads' | 'billing'>('billing');
  const [isEditingGoal, setIsEditingGoal] = useState<boolean>(false);
  const [goalDraft, setGoalDraft] = useState<string>(goal);
  const [billingData, setBillingData] = useState<any[]>([]);
  const [ranking, setRanking] = useState<any[]>([]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      // 1. Fetch Students
      const { data: students, error: studErr } = await supabase
        .from('students')
        .select('id, name, status');

      let activeCount = 0;
      let totalCount = 0;
      if (students) {
        totalCount = students.length;
        activeCount = students.filter((s: any) => s.status === 'Ativo').length;
      }

      // 2. Fetch Protocols for current month
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      const firstDayOfMonthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01`;
      
      const { count: protocolCount } = await supabase
        .from('workout_protocols')
        .select('*', { count: 'exact', head: true })
        .gte('date', firstDayOfMonthStr);

      // 3. Fetch Payments
      const { data: payments } = await supabase
        .from('payments')
        .select('*');

      const currentMonthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
      let calculatedRevenue = 0;
      let monthlyTotalBilled = 0;
      let monthlyUnpaid = 0;

      // Agrupamento para gráfico de faturamento anual
      const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      const billingMap = monthNames.map(m => ({ month: m, recebido: 0, pendente: 0 }));

      if (payments) {
        payments.forEach((p: any) => {
          const isPaidThisMonth = p.status === 'Pago' && (
            (p.payment_date && p.payment_date.startsWith(currentMonthPrefix)) ||
            (!p.payment_date && p.due_date && p.due_date.startsWith(currentMonthPrefix))
          );
          if (isPaidThisMonth) {
            calculatedRevenue += parseFloat(p.amount) || 0;
          }

          const isDueThisMonth = p.due_date && p.due_date.startsWith(currentMonthPrefix);
          if (isDueThisMonth) {
            monthlyTotalBilled += parseFloat(p.amount) || 0;
            if (p.status !== 'Pago') {
              monthlyUnpaid += parseFloat(p.amount) || 0;
            }
          }

          // Agrupamento para gráfico anual
          if (p.due_date) {
            const payDate = new Date(p.due_date);
            if (payDate.getFullYear() === currentYear) {
              const mIdx = payDate.getMonth();
              const amt = parseFloat(p.amount) || 0;
              if (p.status === 'Pago') {
                billingMap[mIdx].recebido += amt;
              } else {
                billingMap[mIdx].pendente += amt;
              }
            }
          }
        });
      }

      setBillingData(billingMap);

      const defaultingPercent = monthlyTotalBilled > 0
        ? Math.round((monthlyUnpaid / monthlyTotalBilled) * 100)
        : 0;

      setStats({
        activeStudents: activeCount,
        totalStudents: totalCount,
        protocolsMonth: protocolCount || 0,
        currentRevenue: calculatedRevenue,
        defaultingRate: defaultingPercent
      });

      // 4. Fetch Recent Activities
      const { data: recentProts } = await supabase
        .from('workout_protocols')
        .select('student_name, date, objective')
        .order('date', { ascending: false })
        .limit(3);

      const { data: recentInsps } = await supabase
        .from('field_inspections')
        .select('student_id, date, weight')
        .order('date', { ascending: false })
        .limit(3);

      const activitiesList: any[] = [];
      if (recentProts) {
        recentProts.forEach((p: any) => {
          activitiesList.push({
            id: `prot-${p.date}-${p.student_name}-${p.objective}`,
            user: p.student_name,
            msg: `Novo protocolo gerado: ${p.objective}`,
            time: p.date ? new Date(p.date).toLocaleDateString('pt-BR') : 'Hoje',
            timestamp: p.date ? new Date(p.date).getTime() : 0
          });
        });
      }

      if (recentInsps && students) {
        recentInsps.forEach((ins: any) => {
          const studentObj = students.find((s: any) => s.id.toString() === ins.student_id.toString());
          if (studentObj) {
            activitiesList.push({
              id: `insp-${ins.date}-${ins.student_id}`,
              user: studentObj.name,
              msg: `Nova inspeção de campo registrada (Peso: ${ins.weight || '-'} kg)`,
              time: ins.date ? new Date(ins.date).toLocaleDateString('pt-BR') : 'Hoje',
              timestamp: ins.date ? new Date(ins.date).getTime() : 0
            });
          }
        });
      }

      activitiesList.sort((a, b) => b.timestamp - a.timestamp);
      if (activitiesList.length === 0) {
        setRecentActivities([]);
      } else {
        setRecentActivities(activitiesList.slice(0, 4));
      }

      // 5. Fetch Protocols & Progress for Attendance Ranking
      const { data: allProtocols } = await supabase
        .from('workout_protocols')
        .select('id, student_id, duration_weeks, workout_data, date')
        .order('date', { ascending: false });

      const { data: allProgress } = await supabase
        .from('student_workout_progress')
        .select('student_id, protocol_id, status');

      const studentRanking: any[] = [];

      if (students) {
        students.forEach((student: any) => {
          const studentProts = allProtocols ? allProtocols.filter((p: any) => p.student_id.toString() === student.id.toString()) : [];
          const latestProt = studentProts[0];

          let attendancePct = 0;
          let completed = 0;
          let totalPlanned = 0;

          if (latestProt) {
            const weeks = parseInt(latestProt.duration_weeks || '4', 10);
            const daysInSplit = latestProt.workout_data?.days?.length || 0;
            totalPlanned = weeks * daysInSplit;

            const studentProg = allProgress ? allProgress.filter((pr: any) => 
              pr.student_id.toString() === student.id.toString() && 
              pr.protocol_id.toString() === latestProt.id.toString() &&
              pr.status === 'REALIZADO'
            ) : [];
            completed = studentProg.length;

            attendancePct = totalPlanned > 0 ? Math.round((completed / totalPlanned) * 100) : 0;
          }

          studentRanking.push({
            id: student.id,
            name: student.name,
            status: student.status,
            attendancePct,
            completed,
            totalPlanned
          });
        });
      }

      studentRanking.sort((a, b) => b.attendancePct - a.attendancePct || b.completed - a.completed);
      setRanking(studentRanking);

    } catch (err) {
      console.error('Error loading dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleSaveGoal = () => {
    const cleanVal = String(Math.max(100, parseFloat(goalDraft) || 10000));
    setGoal(cleanVal);
    setGoalDraft(cleanVal);
    if (typeof window !== 'undefined') {
      localStorage.setItem('elite_coach_goal', cleanVal);
    }
    setIsEditingGoal(false);
    triggerToast(cleanVal);
  };

  const currentRevenue = stats.currentRevenue;
  const goalValue = Math.max(1, parseFloat(goal) || 10000);
  const progressPercent = Math.min(100, Math.round((currentRevenue / goalValue) * 100));
  const remainingGoal = Math.max(0, goalValue - currentRevenue);
  const retentionPercent = stats.totalStudents > 0 ? Math.round((stats.activeStudents / stats.totalStudents) * 100) : 0;
  const currentMonthLabel = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse max-w-[1360px] mx-auto">
        <div className="flex justify-between items-end">
          <div className="space-y-2">
            <div className="h-7 bg-surface-container border border-surface-highest/60 rounded-lg w-48" />
            <div className="h-4 bg-surface-container border border-surface-highest/60 rounded-lg w-64" />
          </div>
          <div className="h-7 bg-surface-container border border-surface-highest/60 rounded-lg w-36" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="bg-surface-container border border-surface-highest/60 h-32 rounded-xl p-5 space-y-3">
              <div className="flex justify-between">
                <div className="w-24 h-3.5 bg-surface-high rounded" />
                <div className="w-16 h-4 bg-surface-high rounded" />
              </div>
              <div className="w-28 h-8 bg-surface-high rounded" />
              <div className="w-32 h-3 bg-surface-high rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-surface-container border border-surface-highest/60 h-80 rounded-xl" />
          <div className="lg:col-span-4 bg-surface-container border border-surface-highest/60 h-80 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-surface-container border border-surface-highest/60 h-64 rounded-xl" />
          <div className="lg:col-span-7 bg-surface-container border border-surface-highest/60 h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1360px] mx-auto">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-title font-bold tracking-tight text-white">Dashboard Geral</h2>
          <p className="text-zinc-400 text-sm mt-0.5 capitalize">
            Visão executiva da sua consultoria &bull; {currentMonthLabel}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          Sistema Sincronizado
        </div>
      </div>

      {/* Row 1: 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: 'Alunos Ativos',
            val: `${stats.activeStudents}`,
            suffix: `/ ${stats.totalStudents}`,
            sub: stats.totalStudents > 0 ? `${retentionPercent}% de alunos ativos` : 'Cadastre seu primeiro aluno',
            badge: stats.activeStudents > 0 ? 'Ativo' : 'Inicial',
            tone: 'green',
          },
          {
            label: 'Protocolos no Mês',
            val: stats.protocolsMonth.toString(),
            suffix: '',
            sub: 'Fichas prescritas no período',
            badge: 'IA Ativa',
            tone: 'gold',
          },
          {
            label: 'Faturamento Recebido',
            val: `R$ ${stats.currentRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
            suffix: '',
            sub: `Meta: R$ ${goalValue.toLocaleString('pt-BR')}`,
            badge: `${progressPercent}% da meta`,
            tone: 'green',
          },
          {
            label: 'Inadimplência',
            val: `${stats.defaultingRate}%`,
            suffix: '',
            sub: stats.defaultingRate > 15 ? 'Requer atenção em cobranças' : 'Fluxo financeiro sob controle',
            badge: stats.defaultingRate > 15 ? 'Atenção' : 'Saudável',
            tone: stats.defaultingRate > 15 ? 'red' : 'green',
          },
        ].map((kpi, i) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: i * 0.05 }}
            className="bg-surface-container border border-surface-highest/80 hover:border-primary/40 p-5 rounded-xl transition-all"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-zinc-400">{kpi.label}</span>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                  kpi.tone === 'red'
                    ? 'bg-red-500/10 text-red-400'
                    : kpi.tone === 'gold'
                    ? 'bg-primary/10 text-primary'
                    : 'bg-emerald-500/10 text-emerald-400'
                }`}
              >
                {kpi.badge}
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-title font-bold tracking-tight text-white tabular-nums flex items-baseline gap-1.5">
              <span>{kpi.val}</span>
              {kpi.suffix && <span className="text-base font-normal text-zinc-500">{kpi.suffix}</span>}
            </div>
            <div className="text-xs text-zinc-500 mt-2 truncate">{kpi.sub}</div>
          </motion.div>
        ))}
      </div>

      {/* Row 2: Asymmetric 8/4 (Performance Chart + Dedicated Monthly Goal Card) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Performance Chart (8 cols) */}
        <div className="lg:col-span-8 bg-surface-container border border-surface-highest/80 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="font-title font-semibold text-base text-white">
                {chartTab === 'billing' ? 'Faturamento Anual' : 'Progressão de Carga Média'}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {chartTab === 'billing'
                  ? 'Receita confirmada vs pendente mês a mês'
                  : 'Evolução semanal consolidada do time (kg)'}
              </p>
            </div>
            <div className="flex p-1 rounded-xl bg-surface border border-surface-highest/70">
              <button
                type="button"
                onClick={() => setChartTab('billing')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  chartTab === 'billing'
                    ? 'bg-primary text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Faturamento
              </button>
              <button
                type="button"
                onClick={() => setChartTab('loads')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  chartTab === 'loads'
                    ? 'bg-primary text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Cargas do Time
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartTab === 'loads' ? (
                <LineChart data={MOCK_PROGRESSION}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={theme === 'light' ? '#e2e8f0' : 'rgba(255,255,255,0.06)'}
                    vertical={false}
                  />
                  <XAxis dataKey="week" stroke="#718079" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#718079" fontSize={12} tickLine={false} axisLine={false} width={40} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: theme === 'light' ? '#ffffff' : '#0f1713',
                      border: theme === 'light' ? '1px solid #dfe5e2' : '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '10px',
                      color: theme === 'light' ? '#111916' : '#f3f6f4',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#d4af37' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="load"
                    name="Carga Média (kg)"
                    stroke="#d4af37"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#d4af37', strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              ) : (
                <BarChart data={billingData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={theme === 'light' ? '#e2e8f0' : 'rgba(255,255,255,0.06)'}
                    vertical={false}
                  />
                  <XAxis dataKey="month" stroke="#718079" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#718079"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    width={52}
                    tickFormatter={(v: any) => `R$${v}`}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: theme === 'light' ? '#ffffff' : '#0f1713',
                      border: theme === 'light' ? '1px solid #dfe5e2' : '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '10px',
                      color: theme === 'light' ? '#111916' : '#f3f6f4',
                      fontSize: '12px',
                    }}
                    formatter={(value: any) => `R$ ${Number(value || 0).toLocaleString('pt-BR')}`}
                  />
                  <Bar dataKey="recebido" name="Recebido" fill="#d4af37" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="pendente" name="Pendente/Atrasado" fill="#ef4444" radius={[6, 6, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dedicated Monthly Goal Card (4 cols) */}
        <div className="lg:col-span-4 bg-surface-container border border-surface-highest/80 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <h3 className="font-title font-semibold text-base text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-primary" />
                Meta Mensal
              </h3>
              <button
                type="button"
                onClick={() => {
                  setGoalDraft(goal);
                  setIsEditingGoal(prev => !prev);
                }}
                className="text-xs font-medium text-primary hover:underline"
              >
                {isEditingGoal ? 'Cancelar' : 'Ajustar meta'}
              </button>
            </div>
            <p className="text-xs text-zinc-400">Acompanhamento de receita em tempo real</p>

            {isEditingGoal && (
              <div className="mt-4 flex items-center gap-2">
                <input
                  type="number"
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  placeholder="Ex: 10000"
                  className="w-full bg-surface border border-primary/40 rounded-lg px-3 py-1.5 text-white text-sm outline-none focus:border-primary tabular-nums"
                />
                <button
                  type="button"
                  onClick={handleSaveGoal}
                  className="px-3.5 py-1.5 rounded-lg bg-primary text-black text-xs font-semibold hover:opacity-90 shrink-0"
                >
                  Salvar
                </button>
              </div>
            )}
          </div>

          <div className="my-6">
            <div className="flex items-baseline justify-between mb-2.5">
              <span className="text-3xl font-title font-bold text-white tabular-nums">{progressPercent}%</span>
              <span className="text-xs text-zinc-400 tabular-nums">
                Alvo: <strong className="text-white">R$ {goalValue.toLocaleString('pt-BR')}</strong>
              </span>
            </div>
            <div className="w-full bg-surface-high rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-primary h-full rounded-full transition-all duration-700"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-zinc-400 mt-2.5 tabular-nums">
              <span>Atual: R$ {currentRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              <span>
                {remainingGoal > 0
                  ? `Faltam R$ ${remainingGoal.toLocaleString('pt-BR')}`
                  : 'Meta batida'}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-surface border border-surface-highest/60 text-xs">
            <div className="font-semibold text-white mb-0.5">Status do objetivo</div>
            <p className="text-zinc-400 leading-relaxed">
              {progressPercent >= 100
                ? 'Parabéns! Você atingiu 100% da meta mensal configurada.'
                : progressPercent >= 70
                ? 'Ritmo forte — você está próximo de bater a meta do mês.'
                : 'Registre pagamentos no Financeiro para acompanhar a evolução automática.'}
            </p>
          </div>
        </div>
      </div>

      {/* Row 3: Asymmetric 5/7 (Arena Elite Ranking + Recent Activity Timeline) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Ranking (5 cols) */}
        <div className="lg:col-span-5 bg-surface-container border border-surface-highest/80 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-title font-semibold text-base text-white">Arena Elite • Assiduidade</h3>
              <p className="text-xs text-zinc-400 mt-0.5">Alunos com maior constância de treinos</p>
            </div>
            {ranking.length > 0 && (
              <span className="text-xs font-semibold text-primary">Top {Math.min(5, ranking.length)}</span>
            )}
          </div>

          <div className="space-y-4">
            {ranking.slice(0, 5).map((student, index) => {
              const isLeader = index === 0 && student.attendancePct > 0;
              return (
                <div key={student.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-xs font-bold tabular-nums w-5 ${
                          isLeader ? 'text-primary' : 'text-zinc-500'
                        }`}
                      >
                        {index + 1}.
                      </span>
                      <span className="font-medium text-white truncate">{student.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-zinc-500 tabular-nums">
                        {student.completed}/{student.totalPlanned}
                      </span>
                      <span
                        className={`text-xs font-semibold tabular-nums min-w-[36px] text-right ${
                          student.attendancePct >= 80 ? 'text-primary' : 'text-zinc-400'
                        }`}
                      >
                        {student.attendancePct}%
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-high overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isLeader
                          ? 'bg-primary'
                          : student.attendancePct >= 80
                          ? 'bg-emerald-500'
                          : 'bg-zinc-500'
                      }`}
                      style={{ width: `${Math.min(100, student.attendancePct)}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {ranking.length === 0 && (
              <div className="py-10 text-center rounded-xl border border-dashed border-surface-highest/70 bg-surface/40">
                <Award className="w-7 h-7 mx-auto mb-2 text-zinc-600" />
                <p className="text-xs font-medium text-zinc-400">Nenhum aluno no ranking ainda</p>
                <p className="text-[11px] text-zinc-500 mt-1">Os resultados aparecem conforme os alunos concluem treinos.</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activities Timeline (7 cols) */}
        <div className="lg:col-span-7 bg-surface-container border border-surface-highest/80 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-title font-semibold text-base text-white">Atividades Recentes</h3>
              <p className="text-xs text-zinc-400 mt-0.5">Últimos protocolos gerados e avaliações registradas</p>
            </div>
            <History className="w-4 h-4 text-zinc-500" />
          </div>

          {recentActivities.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center rounded-xl border border-dashed border-surface-highest/70 bg-surface/40">
              <History className="w-7 h-7 mb-2 text-zinc-600" />
              <p className="text-xs font-medium text-zinc-400">Nenhuma atividade recente</p>
              <p className="text-[11px] text-zinc-500 mt-1 max-w-xs">
                Novos treinos, avaliações e check-ins aparecerão automaticamente nesta linha do tempo.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-surface-highest/50">
              {recentActivities.map((act, idx) => (
                <div key={act.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        idx === 0 ? 'bg-primary' : 'bg-emerald-500/70'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">{act.user}</div>
                      <div className="text-xs text-zinc-400 truncate mt-0.5">{act.msg}</div>
                    </div>
                  </div>
                  <span className="text-xs text-zinc-500 font-mono tabular-nums shrink-0">{act.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast.show && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className="fixed bottom-6 left-6 z-[9999] max-w-sm bg-surface-container border border-primary/35 p-4 rounded-xl flex items-start gap-3 shadow-2xl"
          >
            <div className="p-1.5 bg-primary/10 border border-primary/20 text-primary rounded-lg shrink-0 mt-0.5">
              <Award className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-primary uppercase font-bold tracking-wider block">Meta Atualizada</span>
              <p className="text-zinc-200 text-xs leading-relaxed">{toast.message}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

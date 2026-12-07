'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Search,
  Sparkles,
  LayoutDashboard,
  Users,
  Dumbbell,
  Smartphone,
  MessageSquare,
  Settings,
} from 'lucide-react';

interface ManualPin {
  title: string;
  desc: string;
}

interface ManualModule {
  id: string;
  targetTab: string;
  category: string;
  title: string;
  summary: string;
  mockupCaption: string;
  icon: React.ReactNode;
  pins: ManualPin[];
}

interface ManualViewProps {
  onNavigate: (tab: string) => void;
  userRole?: string;
}

const STORAGE_KEY = 'elite_coach_manual_completed_v2';

const MANUAL_MODULES: ManualModule[] = [
  {
    id: 'dashboard',
    targetTab: 'dashboard',
    category: 'Módulo 1 • Visão Geral',
    title: 'Dashboard Executivo & Metas',
    summary: 'Acompanhe alunos ativos, protocolos criados no mês, faturamento real, inadimplência e ranking de assiduidade em um único painel.',
    mockupCaption: 'Painel Inicial — Clique nos números 1, 2 e 3',
    icon: <LayoutDashboard className="w-4 h-4" />,
    pins: [
      {
        title: 'Cards Executivos em Tempo Real',
        desc: 'Os 4 indicadores puxam automaticamente dados reais do Supabase: total de alunos ativos, protocolos do mês, receita confirmada e taxa de inadimplência.',
      },
      {
        title: 'Gráfico Duplo (Faturamento x Cargas)',
        desc: 'Alterne entre o balanço financeiro mensal (Recebido vs Pendente) e a curva de progressão de carga média da consultoria.',
      },
      {
        title: 'Meta Mensal com Edição Discreta',
        desc: 'Clique em "Ajustar meta" para definir o valor-alvo do mês. A barra de progresso avança automaticamente conforme as mensalidades são marcadas como pagas.',
      },
    ],
  },
  {
    id: 'alunos',
    targetTab: 'alunos',
    category: 'Módulo 2 • Gestão de Alunos',
    title: 'Ficha do Aluno, Anamnese & Postura',
    summary: 'Centralize cadastro completo, histórico clínico, metas corporais, fotos posturais com grade geométrica e gere o Link Público do aluno.',
    mockupCaption: 'Ficha do Aluno — Clique nos números 1, 2 e 3',
    icon: <Users className="w-4 h-4" />,
    pins: [
      {
        title: 'Link Público do Aluno (Sem Login)',
        desc: 'Cada aluno recebe um link exclusivo com token seguro. Compartilhe no WhatsApp para que ele acompanhe treinos, evolução e agende retornos direto no celular.',
      },
      {
        title: 'Anamnese Integrada ao Clinical Guard IA',
        desc: 'Lesões, cirurgias e restrições cadastradas aqui são lidas automaticamente pela IA ao prescrever treinos, bloqueando exercícios contraindicados.',
      },
      {
        title: 'Avaliação Postural & Laudo em PDF',
        desc: 'Envie fotos de Frente, Costas e Perfil, use a linha de prumo calibrável e exporte relatórios em PDF com a logo da sua consultoria.',
      },
    ],
  },
  {
    id: 'protocolos',
    targetTab: 'protocolos',
    category: 'Módulo 3 • Prescrição Inteligente',
    title: 'Criador de Treinos com IA',
    summary: 'Monte fichas personalizadas (Full Body, AB, ABC, ABCD, ABCDE) com inteligência artificial e validação clínica automática.',
    mockupCaption: 'Gerador de Protocolos IA — Clique nos números 1 e 2',
    icon: <Dumbbell className="w-4 h-4" />,
    pins: [
      {
        title: 'AI Clinical Guard (Segurança Clínica)',
        desc: 'Antes de gerar os exercícios, o sistema lê a anamnese do aluno (ex.: condromalácia ou hérnia lombar) e substitui movimentos de risco por alternativas seguras.',
      },
      {
        title: 'Vídeos da Biblioteca + Notificação Automática',
        desc: 'Exercícios cadastrados na aba Biblioteca exibem vídeo demonstrativo no portal do aluno. Ao salvar, você pode notificar via Telegram ou WhatsApp.',
      },
    ],
  },
  {
    id: 'portal',
    targetTab: 'alunos',
    category: 'Módulo 4 • Experiência do Aluno',
    title: 'Portal do Aluno & Modo Offline (PWA)',
    summary: 'O aluno marca exercícios concluídos mesmo sem internet, confirma ciência do cronograma e solicita agendamentos de retorno.',
    mockupCaption: 'Portal Mobile do Aluno — Clique nos números 1 e 2',
    icon: <Smartphone className="w-4 h-4" />,
    pins: [
      {
        title: 'Check-in Offline com Sincronização Automática',
        desc: 'Mesmo em academias sem sinal, o aluno marca os exercícios no celular. Quando a conexão volta, tudo sincroniza e atualiza o Ranking Arena Elite.',
      },
      {
        title: 'Agenda de Retorno Interativa',
        desc: 'O aluno solicita data e horário de reavaliação pelo portal. Você recebe alerta no sino de notificações para confirmar ou sugerir outro horário.',
      },
    ],
  },
  {
    id: 'chat',
    targetTab: 'chat',
    category: 'Módulo 5 • Comunicação',
    title: 'Central de Chat em Tempo Real',
    summary: 'Atenda alunos direto no sistema com envio de texto, imagem, áudio, reações, edição de mensagens e avaliação de atendimento.',
    mockupCaption: 'Chat Interno em Tempo Real — Clique no ponto 1',
    icon: <MessageSquare className="w-4 h-4" />,
    pins: [
      {
        title: 'Atendimento Centralizado em Tempo Real',
        desc: 'Mensagens chegam instantaneamente via Supabase Realtime, com contador de não lidas na barra lateral e no sino do topo.',
      },
    ],
  },
  {
    id: 'config',
    targetTab: 'config',
    category: 'Módulo 6 • White-Label & Gestão',
    title: 'Marca Própria, Equipe & Dados Demo',
    summary: 'Personalize logo, cores e fontes da consultoria, gerencie contas de treinadores, integre o Telegram e carregue dados de demonstração.',
    mockupCaption: 'Painel de Configurações — Clique nos números 1 e 2',
    icon: <Settings className="w-4 h-4" />,
    pins: [
      {
        title: 'Identidade Visual White-Label',
        desc: 'Configure nome, especialidade, logo e cores da sua marca. Tudo se reflete no painel, nos PDFs exportados e no Portal Público do Aluno.',
      },
      {
        title: 'Equipe + Ambiente de Demonstração',
        desc: 'Crie contas com perfil Treinador ou Administrador (com data de validade) e use o bloco "Ambiente de Demonstração" para carregar ou limpar dados [DEMO] com 1 clique.',
      },
    ],
  },
];

export default function ManualView({ onNavigate, userRole }: ManualViewProps) {
  const [activeModIdx, setActiveModIdx] = useState<number>(0);
  const [activePinIdx, setActivePinIdx] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [completedIds, setCompletedIds] = useState<string[]>(['dashboard']);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  const persistCompleted = (next: string[]) => {
    setCompletedIds(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const activeMod = MANUAL_MODULES[activeModIdx];
  const activePin = activeMod.pins[Math.min(activePinIdx, activeMod.pins.length - 1)];
  const isCompleted = completedIds.includes(activeMod.id);
  const progressPct = Math.round((completedIds.length / MANUAL_MODULES.length) * 100);

  const filteredModules = MANUAL_MODULES.map((mod, idx) => ({ mod, idx })).filter(({ mod }) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      mod.title.toLowerCase().includes(q) ||
      mod.summary.toLowerCase().includes(q) ||
      mod.pins.some((p) => p.title.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q))
    );
  });

  const handleSelectModule = (idx: number) => {
    setActiveModIdx(idx);
    setActivePinIdx(0);
  };

  const handleToggleComplete = () => {
    if (isCompleted) {
      persistCompleted(completedIds.filter((id) => id !== activeMod.id));
    } else {
      persistCompleted([...completedIds, activeMod.id]);
    }
  };

  const handleTryInPractice = () => {
    const restricted = activeMod.targetTab === 'config' && userRole !== 'Desenvolvedor' && userRole !== 'Administrador';
    onNavigate(restricted ? 'dashboard' : activeMod.targetTab);
  };

  const renderPinButton = (pinIndex: number, posClass: string) => {
    const isActive = activePinIdx === pinIndex;
    return (
      <button
        type="button"
        onClick={() => setActivePinIdx(pinIndex)}
        aria-label={`Ver dica ${pinIndex + 1}`}
        className={`${posClass} w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold transition-all shadow-lg ${
          isActive
            ? 'bg-primary text-black scale-110 ring-4 ring-primary/35'
            : 'bg-primary/90 text-black hover:scale-110 ring-2 ring-primary/25'
        }`}
      >
        {pinIndex + 1}
      </button>
    );
  };

  const renderInteractiveMockup = () => {
    switch (activeMod.id) {
      case 'dashboard':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2.5 relative">
              <div className="p-3 rounded-xl bg-surface-container border border-surface-highest/80">
                <div className="text-[11px] text-zinc-400">Alunos Ativos</div>
                <div className="text-lg font-bold text-white tabular-nums mt-0.5">18 / 20</div>
              </div>
              <div className="p-3 rounded-xl bg-surface-container border border-surface-highest/80">
                <div className="text-[11px] text-zinc-400">Faturamento</div>
                <div className="text-lg font-bold text-white tabular-nums mt-0.5">R$ 8.450</div>
              </div>
              <div className="p-3 rounded-xl bg-surface-container border border-surface-highest/80">
                <div className="text-[11px] text-zinc-400">Inadimplência</div>
                <div className="text-lg font-bold text-emerald-400 tabular-nums mt-0.5">4%</div>
              </div>
              {renderPinButton(0, 'absolute -top-2.5 left-1/4')}
            </div>
            <div className="grid grid-cols-12 gap-2.5">
              <div className="col-span-7 p-3 rounded-xl bg-surface-container border border-surface-highest/80 relative h-24 flex items-end gap-2">
                <div className="flex-1 h-8 rounded-t bg-surface-high" />
                <div className="flex-1 h-12 rounded-t bg-surface-high" />
                <div className="flex-1 h-14 rounded-t bg-surface-high" />
                <div className="flex-1 h-16 rounded-t bg-primary" />
                {renderPinButton(1, 'absolute top-2 right-2')}
              </div>
              <div className="col-span-5 p-3 rounded-xl bg-surface-container border border-surface-highest/80 relative flex flex-col justify-between">
                <div className="text-xs font-semibold text-white">Meta Mensal • 85%</div>
                <div className="h-2 rounded-full bg-surface-high overflow-hidden">
                  <div className="h-full w-4/5 rounded-full bg-primary" />
                </div>
                {renderPinButton(2, 'absolute -top-2 -right-2')}
              </div>
            </div>
          </div>
        );

      case 'alunos':
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container border border-surface-highest/80 relative">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/15 border border-primary/30 text-primary flex items-center justify-center text-xs font-bold">
                  LF
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">Lucas Ferreira</div>
                  <div className="text-xs text-zinc-400">Hipertrofia • Mesomorfo • Ativo</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-primary/15 text-primary text-xs font-semibold">
                Link Público
              </span>
              {renderPinButton(0, 'absolute -top-2.5 right-3')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-xl bg-surface-container border border-surface-highest/80 relative">
                <div className="text-xs font-semibold text-white mb-1">Anamnese Clínica</div>
                <p className="text-xs text-zinc-400">Condromalácia grau I • Água: 3,0L/dia</p>
                {renderPinButton(1, 'absolute top-2 right-2')}
              </div>
              <div className="p-3.5 rounded-xl bg-surface-container border border-surface-highest/80 relative">
                <div className="text-xs font-semibold text-white mb-1">Avaliação Postural</div>
                <p className="text-xs text-zinc-400">Frente, Costas e Perfil com grade + PDF</p>
                {renderPinButton(2, 'absolute top-2 right-2')}
              </div>
            </div>
          </div>
        );

      case 'protocolos':
        return (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-surface-container border border-primary/35 relative flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-primary flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> AI CLINICAL GUARD ATIVO
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  Verifica lesões da anamnese automaticamente antes de montar os exercícios.
                </p>
              </div>
              {renderPinButton(0, 'shrink-0')}
            </div>
            <div className="p-4 rounded-xl bg-surface-container border border-surface-highest/80 relative flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-white">Treino A — Peito, Ombros &amp; Tríceps</div>
                <p className="text-xs text-zinc-400 mt-1">Vídeos da Biblioteca vinculados + disparo automático</p>
              </div>
              {renderPinButton(1, 'shrink-0')}
            </div>
          </div>
        );

      case 'portal':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-surface-container border border-surface-highest/80 relative">
              <div className="text-xs font-semibold text-white mb-1.5">Check-in de Treino (PWA Offline)</div>
              <div className="text-xs text-zinc-400 space-y-1">
                <div>✓ Supino Inclinado 4x10</div>
                <div>✓ Desenvolvimento 4x10</div>
                <div>○ Tríceps Corda 3x12</div>
              </div>
              {renderPinButton(0, 'absolute top-2.5 right-2.5')}
            </div>
            <div className="p-4 rounded-xl bg-surface-container border border-surface-highest/80 relative">
              <div className="text-xs font-semibold text-white mb-1.5">Agenda de Retorno</div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                O aluno sugere uma data pelo celular e você confirma ou propõe outro horário no painel.
              </p>
              {renderPinButton(1, 'absolute top-2.5 right-2.5')}
            </div>
          </div>
        );

      case 'chat':
        return (
          <div className="p-4 rounded-xl bg-surface-container border border-surface-highest/80 relative space-y-2.5">
            <div className="text-xs px-3 py-2 rounded-xl bg-surface-high text-zinc-200 max-w-[80%]">
              Coach, senti um leve incômodo no ombro no supino, posso adaptar hoje?
            </div>
            <div className="text-xs px-3 py-2 rounded-xl bg-primary/15 border border-primary/30 text-primary max-w-[80%] ml-auto">
              Ótimo avisar! Troque para halteres com pegada neutra e reduza 15% da carga.
            </div>
            {renderPinButton(0, 'absolute top-2.5 right-2.5')}
          </div>
        );

      default:
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-surface-container border border-surface-highest/80 relative">
              <div className="text-xs font-semibold text-white mb-2">Identidade White-Label</div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-primary inline-block" />
                <span className="w-5 h-5 rounded-full bg-surface border border-surface-highest inline-block" />
                <span className="w-5 h-5 rounded-full bg-white border border-surface-highest inline-block" />
              </div>
              {renderPinButton(0, 'absolute top-2.5 right-2.5')}
            </div>
            <div className="p-4 rounded-xl bg-surface-container border border-surface-highest/80 relative">
              <div className="text-xs font-semibold text-white mb-1">Equipe &amp; Dados Demo</div>
              <p className="text-xs text-zinc-400">Perfis com expiração + botão de dados [DEMO] em 1 clique.</p>
              {renderPinButton(1, 'absolute top-2.5 right-2.5')}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-[1360px] mx-auto">
      {/* Header + Progress */}
      <div className="bg-surface-container border border-surface-highest/80 rounded-xl p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            Central de Aprendizado Interativa
          </div>
          <h2 className="text-xl md:text-2xl font-title font-bold text-white tracking-tight">
            Manual Interativo do Sistema
          </h2>
          <p className="text-xs md:text-sm text-zinc-400 mt-1">
            Clique nos pontos numerados <strong className="text-primary">(1, 2, 3)</strong> sobre cada tela ilustrativa para explorar como usar cada recurso.
          </p>
        </div>

        <div className="w-full md:w-64 shrink-0 p-4 rounded-xl bg-surface border border-surface-highest/70">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-white">Seu progresso</span>
            <span className="font-bold text-primary tabular-nums">
              {completedIds.length} / {MANUAL_MODULES.length} módulos
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-surface-high overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Master-Detail Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Module List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar tópico no manual..."
              className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl bg-surface-container border border-surface-highest/80 text-white placeholder-zinc-500 outline-none focus:border-primary/50"
            />
          </div>

          <div className="space-y-2">
            {filteredModules.map(({ mod, idx }) => {
              const selected = idx === activeModIdx;
              const done = completedIds.includes(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleSelectModule(idx)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    selected
                      ? 'bg-primary/10 border-primary/40 text-white'
                      : 'bg-surface-container border-surface-highest/70 hover:border-primary/30 text-zinc-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2 rounded-lg shrink-0 ${selected ? 'bg-primary/15 text-primary' : 'bg-surface-high text-zinc-400'}`}>
                      {mod.icon}
                    </div>
                    <div className="min-w-0">
                      <div className={`text-[10px] font-bold uppercase tracking-wider ${selected ? 'text-primary' : 'text-zinc-500'}`}>
                        Módulo {idx + 1}
                      </div>
                      <div className="text-xs font-semibold truncate mt-0.5 text-white">{mod.title}</div>
                    </div>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] shrink-0 ${
                      done ? 'bg-emerald-500/15 text-emerald-400' : 'bg-surface-high text-zinc-500'
                    }`}
                  >
                    {done ? '✓' : idx + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Visual Canvas */}
        <motion.div
          key={activeMod.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="lg:col-span-8 bg-surface-container border border-surface-highest/80 rounded-xl p-5 md:p-6 flex flex-col justify-between gap-5"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-surface-highest/70">
              <div>
                <span className="text-xs font-semibold text-primary">{activeMod.category}</span>
                <h3 className="text-lg font-title font-bold text-white mt-0.5">{activeMod.title}</h3>
              </div>
              <button
                type="button"
                onClick={handleToggleComplete}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  isCompleted
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-surface border-surface-highest text-zinc-400 hover:text-white hover:border-primary/40'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isCompleted ? 'Módulo concluído' : 'Marcar como concluído'}
              </button>
            </div>

            <p className="text-xs md:text-sm text-zinc-400 mt-3 leading-relaxed">{activeMod.summary}</p>

            {/* Interactive Visual Diagram */}
            <div className="mt-5 rounded-2xl p-4 md:p-5 bg-surface-high/60 border border-primary/25">
              <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-3">
                <span className="font-semibold uppercase tracking-wider">{activeMod.mockupCaption}</span>
                <span className="text-primary font-semibold">Interativo</span>
              </div>
              <div className="rounded-xl p-4 bg-surface border border-surface-highest/70">
                {renderInteractiveMockup()}
              </div>
            </div>

            {/* Active Pin Detail Box */}
            <div className="mt-4 p-4 rounded-xl bg-primary/10 border border-primary/30 flex items-start gap-3.5">
              <div className="w-7 h-7 rounded-full bg-primary text-black flex items-center justify-center font-extrabold text-xs shrink-0">
                {activePinIdx + 1}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white">{activePin.title}</div>
                <p className="text-xs text-zinc-300 mt-1 leading-relaxed">{activePin.desc}</p>
              </div>
            </div>
          </div>

          {/* Footer Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-surface-highest/70">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectModule((activeModIdx - 1 + MANUAL_MODULES.length) % MANUAL_MODULES.length)}
                className="px-3 py-2 rounded-xl bg-surface border border-surface-highest text-xs font-medium text-zinc-300 hover:text-white hover:border-primary/40 flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Anterior
              </button>
              <button
                type="button"
                onClick={() => handleSelectModule((activeModIdx + 1) % MANUAL_MODULES.length)}
                className="px-3 py-2 rounded-xl bg-surface border border-surface-highest text-xs font-medium text-zinc-300 hover:text-white hover:border-primary/40 flex items-center gap-1"
              >
                Próximo <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleTryInPractice}
              className="px-4 py-2 rounded-xl bg-primary text-black text-xs font-semibold hover:opacity-90 flex items-center gap-1.5 transition-all"
            >
              <span>Testar esta tela na prática</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

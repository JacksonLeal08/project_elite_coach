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
  CreditCard,
  Video,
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
    title: 'Dashboard Executivo, Metas & Tema',
    summary:
      'Acompanhe alunos ativos, protocolos do mês, faturamento real, inadimplência, assiduidade e personalize sua visualização com menu recolhível e troca instantânea de tema.',
    mockupCaption: 'Painel Inicial — Clique nos números 1, 2 e 3',
    icon: <LayoutDashboard className="w-4 h-4" />,
    pins: [
      {
        title: 'Cards Executivos em Tempo Real',
        desc: 'Os 4 indicadores puxam automaticamente dados do Supabase: alunos ativos, protocolos do mês, receita confirmada e taxa de inadimplência.',
      },
      {
        title: 'Gráfico Duplo + Meta Mensal',
        desc: 'Alterne entre Faturamento Anual e Cargas do Time. No card ao lado, clique em "Ajustar meta" para definir o valor-alvo mensal e acompanhar o progresso.',
      },
      {
        title: 'Tema Claro/Escuro (1 Clique) & Menu Recolhível',
        desc: 'Clique 1 vez no ícone ☀️/🌙 no topo para alternar instantaneamente entre Tema Claro e Escuro, e recolha a barra lateral sempre que quiser mais espaço em tela.',
      },
    ],
  },
  {
    id: 'alunos',
    targetTab: 'alunos',
    category: 'Módulo 2 • Gestão Clínica',
    title: 'Alunos, Anamnese, Postura & Inspeções',
    summary:
      'Centralize ficha completa do aluno, anamnese clínica, fotos posturais com grade calibrável, inspeções de campo (peso, % gordura, medidas) e Link Público.',
    mockupCaption: 'Ficha do Aluno — Clique nos números 1, 2 e 3',
    icon: <Users className="w-4 h-4" />,
    pins: [
      {
        title: 'Link Público do Aluno (Sem Login)',
        desc: 'Cada aluno tem um link exclusivo com token seguro. Envie pelo WhatsApp para ele acessar treinos, gráficos de evolução e agendamentos direto do celular.',
      },
      {
        title: 'Anamnese Integrada ao Clinical Guard IA',
        desc: 'Restrições médicas, cirurgias e lesões registradas aqui são lidas automaticamente pela IA ao prescrever treinos, bloqueando movimentos de risco.',
      },
      {
        title: 'Avaliação Postural, Inspeções & Laudo PDF',
        desc: 'Suba fotos de Frente, Costas e Perfil com linha de prumo, registre novas avaliações na aba Inspeções e gere laudos completos em PDF com sua marca.',
      },
    ],
  },
  {
    id: 'protocolos',
    targetTab: 'protocolos',
    category: 'Módulo 3 • Prescrição Inteligente',
    title: 'Criador de Treinos com IA',
    summary:
      'Monte protocolos completos (Full Body, AB, ABC, ABCD, ABCDE) com inteligência artificial, validação clínica automática e integração com sua Biblioteca de vídeos.',
    mockupCaption: 'Gerador de Protocolos IA — Clique nos números 1 e 2',
    icon: <Dumbbell className="w-4 h-4" />,
    pins: [
      {
        title: 'AI Clinical Guard (Segurança Clínica)',
        desc: 'Antes de sugerir exercícios, a IA analisa a anamnese do aluno (ex.: condromalácia ou hérnia lombar) e adapta a prescrição com segurança.',
      },
      {
        title: 'Vídeos Vinculados + Notificação ao Salvar',
        desc: 'Os exercícios cadastrados na Biblioteca aparecem com vídeo demonstrativo no portal do aluno. Ao salvar, você pode notificá-lo via Telegram ou WhatsApp.',
      },
    ],
  },
  {
    id: 'biblioteca',
    targetTab: 'biblioteca',
    category: 'Módulo 4 • Catálogo & Mídia',
    title: 'Biblioteca & Catálogo Inicial (27 Exercícios)',
    summary:
      'Organize exercícios por modalidade (Pernas, Glúteo, Peito, Costas, Ombros, Braços, Abdômen, Cardio e Outros) com vídeos do YouTube/Vimeo ou upload direto.',
    mockupCaption: 'Biblioteca de Exercícios — Clique nos números 1 e 2',
    icon: <Video className="w-4 h-4" />,
    pins: [
      {
        title: 'Catálogo Inicial em 1 Clique (27 Exercícios)',
        desc: 'Clique em "Carregar Catálogo Inicial (27)" para preencher automaticamente todas as 9 modalidades com 3 exercícios cada — sem duplicar nada e disponível para toda a equipe e novos usuários.',
      },
      {
        title: 'Vídeos por Link ou Upload Direto (MP4/MOV)',
        desc: 'Cadastre links do YouTube/Shorts/Vimeo ou envie vídeos curtos direto para o Storage do Supabase; eles aparecem automaticamente nas fichas do aluno.',
      },
    ],
  },
  {
    id: 'portal',
    targetTab: 'alunos',
    category: 'Módulo 5 • Experiência do Aluno',
    title: 'Portal do Aluno & Modo Offline (PWA)',
    summary:
      'O aluno marca exercícios concluídos mesmo sem internet na academia, confirma ciência do cronograma e solicita agendamentos de retorno.',
    mockupCaption: 'Portal Mobile do Aluno — Clique nos números 1 e 2',
    icon: <Smartphone className="w-4 h-4" />,
    pins: [
      {
        title: 'Check-in Offline com Sincronização Automática',
        desc: 'Mesmo sem sinal de internet, o aluno marca os exercícios concluídos no celular. Ao reconectar, tudo sincroniza e atualiza o Ranking Arena Elite.',
      },
      {
        title: 'Agenda de Retorno Interativa',
        desc: 'Quando o aluno solicita data/horário de reavaliação pelo portal, você recebe notificação no sino do topo para confirmar ou sugerir outro horário.',
      },
    ],
  },
  {
    id: 'chat',
    targetTab: 'chat',
    category: 'Módulo 6 • Comunicação',
    title: 'Central de Chat em Tempo Real',
    summary:
      'Converse com cada aluno dentro do próprio sistema por texto, imagem e áudio — com reações, edição de mensagens e avaliação do atendimento.',
    mockupCaption: 'Chat Interno em Tempo Real — Clique nos números 1 e 2',
    icon: <MessageSquare className="w-4 h-4" />,
    pins: [
      {
        title: 'Mensagens em Tempo Real (Texto, Foto e Áudio)',
        desc: 'As mensagens chegam instantaneamente via Supabase Realtime, com contador de não lidas na barra lateral e no sino de notificações.',
      },
      {
        title: 'Reações, Respostas e Avaliação',
        desc: 'Responda mensagens específicas, reaja com emojis, edite ou apague se necessário e acompanhe a nota de satisfação do aluno no cabeçalho da sala.',
      },
    ],
  },
  {
    id: 'financeiro',
    targetTab: 'financeiro',
    category: 'Módulo 7 • Controle Financeiro',
    title: 'Financeiro, Mensalidades & Custos',
    summary:
      'Gerencie mensalidades por aluno, despesas operacionais, lucro líquido mensal, alertas visuais de atraso e envio rápido de cobrança via WhatsApp.',
    mockupCaption: 'Painel Financeiro — Clique nos números 1 e 2',
    icon: <CreditCard className="w-4 h-4" />,
    pins: [
      {
        title: 'Receitas, Custos e Lucro Líquido',
        desc: 'Registre mensalidades (Mensal, Trimestral, Semestral, Anual) e custos fixos (aluguel, marketing, ferramentas) para ver seu resultado real no Dashboard.',
      },
      {
        title: 'Alerta de Atraso & Cobrança Rápida',
        desc: 'Faturas vencidas ganham destaque vermelho automático e botão direto para enviar lembrete amigável no WhatsApp do aluno ou marcar como pago em 1 clique.',
      },
    ],
  },
  {
    id: 'config',
    targetTab: 'config',
    category: 'Módulo 8 • White-Label & Gestão',
    title: 'Marca Própria, Equipe & Dados Demo',
    summary:
      'Personalize logo, cores e fontes da consultoria, crie contas de treinadores com validade, integre notificações no Telegram e gerencie dados de demonstração.',
    mockupCaption: 'Painel de Configurações — Clique nos números 1 e 2',
    icon: <Settings className="w-4 h-4" />,
    pins: [
      {
        title: 'Identidade Visual White-Label + Telegram',
        desc: 'Configure nome, especialidade, logo e paleta de cores (aplicados ao painel, PDFs e Portal do Aluno) e conecte seu Bot do Telegram para avisos automáticos.',
      },
      {
        title: 'Equipe + Ambiente de Demonstração ([DEMO])',
        desc: 'Adicione Treinadores ou Administradores com data de validade e use o bloco "Ambiente de Demonstração" para carregar ou limpar alunos/treinos/faturas [DEMO] com 1 clique.',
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
  const validCompletedCount = completedIds.filter((id) => MANUAL_MODULES.some((m) => m.id === id)).length;
  const progressPct = Math.round((validCompletedCount / MANUAL_MODULES.length) * 100);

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
    const isAdminOrDev = userRole === 'Desenvolvedor' || userRole === 'Administrador';
    const restricted = (activeMod.targetTab === 'config' || activeMod.targetTab === 'financeiro') && !isAdminOrDev;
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
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container border border-surface-highest/80 relative">
              <span className="text-[11px] font-medium text-zinc-400">Topbar Limpa • Menu Recolhível + ☀️/🌙 Tema 1-Clique</span>
              {renderPinButton(2, 'shrink-0')}
            </div>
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
              <div className="col-span-7 p-3 rounded-xl bg-surface-container border border-surface-highest/80 h-20 flex items-end gap-2">
                <div className="flex-1 h-7 rounded-t bg-surface-high" />
                <div className="flex-1 h-10 rounded-t bg-surface-high" />
                <div className="flex-1 h-12 rounded-t bg-surface-high" />
                <div className="flex-1 h-14 rounded-t bg-primary" />
              </div>
              <div className="col-span-5 p-3 rounded-xl bg-surface-container border border-surface-highest/80 relative flex flex-col justify-between">
                <div className="text-xs font-semibold text-white">Meta Mensal • 85%</div>
                <div className="h-2 rounded-full bg-surface-high overflow-hidden">
                  <div className="h-full w-4/5 rounded-full bg-primary" />
                </div>
                {renderPinButton(1, 'absolute -top-2 -right-2')}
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
                <div className="text-xs font-semibold text-white mb-1">Postura, Inspeções &amp; PDF</div>
                <p className="text-xs text-zinc-400">3 ângulos + composição corporal + laudo PDF</p>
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

      case 'biblioteca':
        return (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-surface-container border border-primary/35 relative flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-primary flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Carregar Catálogo Inicial (27)
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  Pernas • Glúteo • Peito • Costas • Ombros • Braços • Abdômen • Cardio • Outros
                </p>
              </div>
              {renderPinButton(0, 'shrink-0')}
            </div>
            <div className="p-4 rounded-xl bg-surface-container border border-surface-highest/80 relative flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-white">Agachamento Livre • Vídeo + Instruções</div>
                <p className="text-xs text-zinc-400 mt-1">Suporte a YouTube/Shorts, Vimeo ou upload direto de MP4/MOV</p>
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
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-surface-container border border-surface-highest/80 relative space-y-2.5">
              <div className="text-xs px-3 py-2 rounded-xl bg-surface-high text-zinc-200 max-w-[80%]">
                Coach, senti um leve incômodo no ombro no supino, posso adaptar hoje?
              </div>
              <div className="text-xs px-3 py-2 rounded-xl bg-primary/15 border border-primary/30 text-primary max-w-[80%] ml-auto">
                Ótimo avisar! Troque para halteres com pegada neutra e reduza 15% da carga.
              </div>
              {renderPinButton(0, 'absolute top-2.5 right-2.5')}
            </div>
            <div className="p-3 rounded-xl bg-surface-container border border-surface-highest/80 relative flex items-center justify-between text-xs text-zinc-400">
              <span>👍 Reações &bull; 🎙️ Mensagem de voz &bull; ⭐ Avaliação do atendimento</span>
              {renderPinButton(1, 'shrink-0')}
            </div>
          </div>
        );

      case 'financeiro':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2.5 relative">
              <div className="p-3 rounded-xl bg-surface-container border border-surface-highest/80">
                <div className="text-[11px] text-zinc-400">Recebido</div>
                <div className="text-base font-bold text-emerald-400 tabular-nums mt-0.5">R$ 8.450</div>
              </div>
              <div className="p-3 rounded-xl bg-surface-container border border-surface-highest/80">
                <div className="text-[11px] text-zinc-400">Custos</div>
                <div className="text-base font-bold text-white tabular-nums mt-0.5">R$ 1.240</div>
              </div>
              <div className="p-3 rounded-xl bg-surface-container border border-surface-highest/80">
                <div className="text-[11px] text-zinc-400">Lucro Líquido</div>
                <div className="text-base font-bold text-primary tabular-nums mt-0.5">R$ 7.210</div>
              </div>
              {renderPinButton(0, 'absolute -top-2.5 right-2')}
            </div>
            <div className="p-3.5 rounded-xl bg-surface-container border border-red-500/30 relative flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-white">Mensalidade em atraso • Lembrete WhatsApp</div>
                <p className="text-xs text-zinc-400 mt-0.5">Botão direto para cobrar ou dar baixa em 1 clique</p>
              </div>
              {renderPinButton(1, 'shrink-0')}
            </div>
          </div>
        );

      default:
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-surface-container border border-surface-highest/80 relative">
              <div className="text-xs font-semibold text-white mb-2">Identidade White-Label &amp; Telegram</div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-primary inline-block" />
                <span className="w-5 h-5 rounded-full bg-surface border border-surface-highest inline-block" />
                <span className="w-5 h-5 rounded-full bg-white border border-surface-highest inline-block" />
              </div>
              {renderPinButton(0, 'absolute top-2.5 right-2.5')}
            </div>
            <div className="p-4 rounded-xl bg-surface-container border border-surface-highest/80 relative">
              <div className="text-xs font-semibold text-white mb-1">Equipe &amp; Dados Demo [DEMO]</div>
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
            Central de Aprendizado Interativa • Atualizado v2.1
          </div>
          <h2 className="text-xl md:text-2xl font-title font-bold text-white tracking-tight">
            Manual Interativo do Sistema
          </h2>
          <p className="text-xs md:text-sm text-zinc-400 mt-1">
            Clique nos pontos numerados <strong className="text-primary">(1, 2, 3)</strong> sobre cada tela ilustrativa para explorar todos os recursos do Elite Coach.
          </p>
        </div>

        <div className="w-full md:w-64 shrink-0 p-4 rounded-xl bg-surface border border-surface-highest/70">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-white">Seu progresso</span>
            <span className="font-bold text-primary tabular-nums">
              {validCompletedCount} / {MANUAL_MODULES.length} módulos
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

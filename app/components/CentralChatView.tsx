'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { supabase } from '../utils/supabase';
import {
  Search,
  MessageSquare,
  Sparkles,
  Loader2,
  Pin,
  BellOff,
  Bell,
  MoreVertical,
  User,
  Trash2,
  Ban,
  Eraser,
  Check,
  Circle,
  X,
  ExternalLink,
  Activity,
  CreditCard,
  Tag,
  StickyNote,
} from 'lucide-react';
import ChatComponent from './ChatComponent';
import {
  CHAT_EXPORT_FORMATS,
  ChatExportFormat,
  exportChatConversation,
} from '../utils/chatExport';

interface Student {
  id: string;
  name: string;
  photo_avatar_url?: string;
  email?: string;
  phone_number?: string;
  goal?: string;
  status?: string;
}

interface ChatRoomPrefs {
  roomId?: string;
  pinned: boolean;
  muted: boolean;
  blocked: boolean;
  manualUnread: boolean;
  tag: string;
  note: string;
}

interface StudentQuickSummary {
  latestWorkoutTitle: string;
  financialStatus: string;
  loading: boolean;
}

interface CentralChatViewProps {
  currentUser: any;
  unreadStudents: string[];
  setQuickChatStudent: (student: any | null) => void;
  onOpenStudentProfile?: (studentId: string) => void;
}

type FilterMode = 'all' | 'unread' | 'pinned' | 'blocked';

const CONVERSATION_TAGS = ['Prioridade', 'Check-in', 'Renovação', 'Atenção Médica'];

const DEFAULT_PREF: ChatRoomPrefs = {
  pinned: false,
  muted: false,
  blocked: false,
  manualUnread: false,
  tag: '',
  note: '',
};

export default function CentralChatView({
  currentUser,
  unreadStudents,
  setQuickChatStudent,
  onOpenStudentProfile,
}: CentralChatViewProps) {
  const coachId = (currentUser?.id || '').toString();
  const prefsStorageKey = `elite_coach_chat_prefs_v1_${coachId || 'default'}`;

  const [students, setStudents] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [lastMessages, setLastMessages] = useState<
    Record<string, { text: string; time: string; rawTime?: string }>
  >({});
  const [roomPrefs, setRoomPrefs] = useState<Record<string, ChatRoomPrefs>>({});
  const [chatRefreshKey, setChatRefreshKey] = useState(0);

  // Right-side Student Summary Drawer
  const [infoDrawerOpen, setInfoDrawerOpen] = useState(false);
  const [studentSummary, setStudentSummary] = useState<StudentQuickSummary>({
    latestWorkoutTitle: '—',
    financialStatus: '—',
    loading: false,
  });

  // Floating Context Menu (Right-click / ⋮ / Header ⚙️)
  const [contextMenu, setContextMenu] = useState<{
    studentId: string;
    x: number;
    y: number;
  } | null>(null);

  // Confirmation modal (Clear / Delete)
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const noteSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Resizable Desktop Sidebar Splitter
  const [sidebarWidth, setSidebarWidth] = useState(330);
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const persistPrefsLocally = useCallback(
    (next: Record<string, ChatRoomPrefs>) => {
      if (typeof window === 'undefined') return;
      try {
        localStorage.setItem(prefsStorageKey, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    },
    [prefsStorageKey]
  );

  // Close context menu on global click or Escape
  useEffect(() => {
    const onGlobalClick = () => setContextMenu(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setContextMenu(null);
        setConfirmModal(null);
      }
    };
    window.addEventListener('click', onGlobalClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('click', onGlobalClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Splitter mouse listeners
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const newWidth = e.clientX - rect.left;
      if (newWidth >= 250 && newWidth <= 440) {
        setSidebarWidth(newWidth);
      }
    };
    const handleMouseUp = () => setIsResizing(false);

    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  // Fetch Last Messages Previews
  const fetchLastMessages = useCallback(
    async (studentList: Student[]) => {
      if (!coachId) return;
      try {
        const { data, error } = await supabase
          .from('chat_messages')
          .select('room_id, message, created_at, sender_id, message_type, chat_rooms!inner(student_id)')
          .order('created_at', { ascending: false });

        if (error) throw error;

        if (data) {
          const previews: Record<string, { text: string; time: string; rawTime?: string }> = {};
          studentList.forEach((student) => {
            const studentMsgs = data.filter((m) => {
              const room = m.chat_rooms;
              const sId = Array.isArray(room) ? room[0]?.student_id : (room as any)?.student_id;
              return sId === student.id;
            });

            if (studentMsgs.length > 0) {
              const lastMsg = studentMsgs[0];
              const lower = (lastMsg.message || '').toLowerCase();
              const isAudio =
                lastMsg.message_type === 'audio' ||
                lower.startsWith('data:audio/') ||
                (lower.startsWith('http') &&
                  (lower.endsWith('.webm') ||
                    lower.endsWith('.wav') ||
                    lower.endsWith('.mp3') ||
                    lower.endsWith('.ogg') ||
                    lower.endsWith('.m4a') ||
                    lower.includes('audio')));

              previews[student.id] = {
                text: isAudio
                  ? '🎤 [Áudio]'
                  : lastMsg.message_type === 'image' || lower.startsWith('data:image/')
                  ? '📷 [Imagem]'
                  : lastMsg.message.startsWith('http')
                  ? lastMsg.message.includes('/chat-attachments/')
                    ? '📷 [Mídia]'
                    : '🔗 [Link]'
                  : lastMsg.message,
                time: new Date(lastMsg.created_at).toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                }),
                rawTime: lastMsg.created_at,
              };
            }
          });
          setLastMessages(previews);
        }
      } catch (err) {
        console.error('Erro ao carregar prévias das mensagens:', err);
      }
    },
    [coachId]
  );

  // Load Students + Room Preferences (localStorage + Supabase merge)
  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      try {
        let localMap: Record<string, ChatRoomPrefs> = {};
        if (typeof window !== 'undefined') {
          try {
            const raw = localStorage.getItem(prefsStorageKey);
            if (raw) localMap = JSON.parse(raw);
          } catch {
            // ignore
          }
        }

        const { data: studentRows, error: studentErr } = await supabase
          .from('students')
          .select('id, name, photo_avatar_url, email, phone_number, goal, status')
          .order('name', { ascending: true });

        if (studentErr) throw studentErr;
        const list = (studentRows || []) as Student[];
        setStudents(list);

        // Try loading upgraded columns from chat_rooms; fallback gracefully if migration not run yet
        if (coachId) {
          let roomsData: any[] | null = null;
          const fullRes = await supabase
            .from('chat_rooms')
            .select('id, student_id, is_pinned, is_muted, is_blocked, conversation_tag, private_note')
            .eq('coach_id', coachId);

          if (fullRes.error) {
            const basicRes = await supabase
              .from('chat_rooms')
              .select('id, student_id')
              .eq('coach_id', coachId);
            roomsData = basicRes.data || [];
          } else {
            roomsData = fullRes.data || [];
          }

          const merged: Record<string, ChatRoomPrefs> = { ...localMap };
          roomsData.forEach((r) => {
            const existing = merged[r.student_id] || { ...DEFAULT_PREF };
            merged[r.student_id] = {
              roomId: r.id,
              pinned: typeof r.is_pinned === 'boolean' ? r.is_pinned : existing.pinned,
              muted: typeof r.is_muted === 'boolean' ? r.is_muted : existing.muted,
              blocked: typeof r.is_blocked === 'boolean' ? r.is_blocked : existing.blocked,
              manualUnread: existing.manualUnread,
              tag: typeof r.conversation_tag === 'string' ? r.conversation_tag : existing.tag,
              note: typeof r.private_note === 'string' ? r.private_note : existing.note,
            };
          });
          setRoomPrefs(merged);
          persistPrefsLocally(merged);
        } else {
          setRoomPrefs(localMap);
        }

        await fetchLastMessages(list);
      } catch (err) {
        console.error('Erro ao carregar Central de Chat:', err);
      } finally {
        setLoading(false);
      }
    };

    loadAll();
  }, [coachId, prefsStorageKey, fetchLastMessages, persistPrefsLocally]);

  // Load Student Quick Summary when Info Drawer is opened or selected student changes
  useEffect(() => {
    if (!selectedStudent || !infoDrawerOpen) return;
    let active = true;

    const loadSummary = async () => {
      setStudentSummary({ latestWorkoutTitle: '...', financialStatus: '...', loading: true });
      try {
        const [workoutsRes, financeRes] = await Promise.all([
          supabase
            .from('workout_protocols')
            .select('objective, split')
            .eq('student_id', selectedStudent.id)
            .order('created_at', { ascending: false })
            .limit(1),
          supabase
            .from('payments')
            .select('status, plan_name')
            .eq('student_id', selectedStudent.id)
            .order('due_date', { ascending: false })
            .limit(1),
        ]);

        if (!active) return;

        const protocol = workoutsRes.data?.[0];
        const latestWorkoutTitle = protocol
          ? [protocol.objective, protocol.split].filter(Boolean).join(' • ') || 'Protocolo ativo'
          : 'Sem treino ativo';
        const fin = financeRes.data?.[0];
        const financialStatus = fin
          ? `${fin.plan_name || 'Plano'} • ${fin.status || 'Ativo'}`
          : 'Sem fatura lançada';

        setStudentSummary({ latestWorkoutTitle, financialStatus, loading: false });
      } catch {
        if (active) {
          setStudentSummary({
            latestWorkoutTitle: 'Indisponível',
            financialStatus: 'Indisponível',
            loading: false,
          });
        }
      }
    };

    loadSummary();
    return () => {
      active = false;
    };
  }, [selectedStudent, infoDrawerOpen]);

  // Helper: sync room preference to Supabase (gracefully silent if columns not migrated yet)
  const syncPrefToSupabase = useCallback(
    async (studentId: string, patch: Partial<ChatRoomPrefs>) => {
      if (!coachId) return;
      try {
        const dbPayload: Record<string, any> = {};
        if (typeof patch.pinned === 'boolean') dbPayload.is_pinned = patch.pinned;
        if (typeof patch.muted === 'boolean') dbPayload.is_muted = patch.muted;
        if (typeof patch.blocked === 'boolean') dbPayload.is_blocked = patch.blocked;
        if (typeof patch.tag === 'string') dbPayload.conversation_tag = patch.tag || null;
        if (typeof patch.note === 'string') dbPayload.private_note = patch.note || null;
        if (Object.keys(dbPayload).length === 0) return;

        const existingRoomId = roomPrefs[studentId]?.roomId;
        if (existingRoomId) {
          await supabase.from('chat_rooms').update(dbPayload).eq('id', existingRoomId);
        } else {
          const { data: room } = await supabase
            .from('chat_rooms')
            .select('id')
            .eq('student_id', studentId)
            .eq('coach_id', coachId)
            .maybeSingle();

          if (room?.id) {
            await supabase.from('chat_rooms').update(dbPayload).eq('id', room.id);
          } else {
            await supabase.from('chat_rooms').insert({
              student_id: studentId,
              coach_id: coachId,
              ...dbPayload,
            });
          }
        }
      } catch {
        // Silent fallback: localStorage keeps everything working even before SQL migration
      }
    },
    [coachId, roomPrefs]
  );

  const updateStudentPref = useCallback(
    (studentId: string, patch: Partial<ChatRoomPrefs>, skipDbSync = false) => {
      setRoomPrefs((prev) => {
        const current = prev[studentId] || { ...DEFAULT_PREF };
        const next = { ...prev, [studentId]: { ...current, ...patch } };
        persistPrefsLocally(next);
        return next;
      });
      if (!skipDbSync) {
        syncPrefToSupabase(studentId, patch);
      }
    },
    [persistPrefsLocally, syncPrefToSupabase]
  );

  const getPref = useCallback(
    (studentId: string): ChatRoomPrefs => roomPrefs[studentId] || DEFAULT_PREF,
    [roomPrefs]
  );

  // Open Context Menu safely positioned within viewport
  const openContextMenu = (e: React.MouseEvent, studentId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const menuW = 250;
    const menuH = 420;
    const x = Math.max(12, Math.min(e.clientX, window.innerWidth - menuW - 12));
    const y = Math.max(12, Math.min(e.clientY, window.innerHeight - menuH - 12));
    setContextMenu({ studentId, x, y });
  };

  // Quick Export directly from Context Menu (works even for unselected students!)
  const handleQuickExportStudent = async (studentId: string, format: ChatExportFormat) => {
    setContextMenu(null);
    const student = students.find((s) => s.id === studentId);
    if (!student || !coachId) return;

    try {
      const { data: room } = await supabase
        .from('chat_rooms')
        .select('id')
        .eq('student_id', student.id)
        .eq('coach_id', coachId)
        .maybeSingle();

      let msgs: any[] = [];
      if (room?.id) {
        const { data } = await supabase
          .from('chat_messages')
          .select('*')
          .eq('room_id', room.id)
          .order('created_at', { ascending: true });
        msgs = data || [];
      }

      const pref = getPref(student.id);
      const filename = await exportChatConversation(format, {
        studentName: student.name,
        studentGoal: student.goal,
        studentStatus: student.status,
        studentTag: pref.tag,
        coachId,
        messages: msgs,
      });
      showToast(`📥 Exportado: ${filename}`);
    } catch (err) {
      console.error('Erro ao exportar conversa:', err);
      showToast('⚠️ Não foi possível exportar esta conversa.');
    }
  };

  // Clear all messages of a student's room
  const handleClearMessages = (student: Student) => {
    setContextMenu(null);
    setConfirmModal({
      title: 'Limpar mensagens',
      message: `Deseja apagar todo o histórico de mensagens com ${student.name}? O cadastro do aluno continuará intacto.`,
      confirmLabel: 'Limpar histórico',
      onConfirm: async () => {
        setActionBusy(true);
        try {
          const { data: room } = await supabase
            .from('chat_rooms')
            .select('id')
            .eq('student_id', student.id)
            .eq('coach_id', coachId)
            .maybeSingle();

          if (room?.id) {
            const { error } = await supabase.from('chat_messages').delete().eq('room_id', room.id);
            if (error) throw error;
          }

          setLastMessages((prev) => {
            const copy = { ...prev };
            delete copy[student.id];
            return copy;
          });
          setChatRefreshKey((k) => k + 1);
          showToast(`🧹 Mensagens de ${student.name} limpas.`);
        } catch (err) {
          console.error('Erro ao limpar mensagens:', err);
          showToast('⚠️ Erro ao limpar histórico no banco.');
        } finally {
          setActionBusy(false);
          setConfirmModal(null);
        }
      },
    });
  };

  // Delete conversation room (cascades messages, keeps student!)
  const handleDeleteConversation = (student: Student) => {
    setContextMenu(null);
    setConfirmModal({
      title: 'Excluir conversa',
      message: `Remover a sala de chat e todas as mensagens de ${student.name}? O aluno continua cadastrado normalmente na aba Alunos.`,
      confirmLabel: 'Excluir conversa',
      onConfirm: async () => {
        setActionBusy(true);
        try {
          const { data: room } = await supabase
            .from('chat_rooms')
            .select('id')
            .eq('student_id', student.id)
            .eq('coach_id', coachId)
            .maybeSingle();

          if (room?.id) {
            await supabase.from('chat_messages').delete().eq('room_id', room.id);
            const { error } = await supabase.from('chat_rooms').delete().eq('id', room.id);
            if (error) throw error;
          }

          setLastMessages((prev) => {
            const copy = { ...prev };
            delete copy[student.id];
            return copy;
          });
          updateStudentPref(
            student.id,
            { roomId: undefined, pinned: false, manualUnread: false },
            true
          );
          if (selectedStudent?.id === student.id) {
            setSelectedStudent(null);
          }
          setChatRefreshKey((k) => k + 1);
          showToast(`🗑️ Conversa de ${student.name} excluída.`);
        } catch (err) {
          console.error('Erro ao excluir conversa:', err);
          showToast('⚠️ Erro ao excluir conversa.');
        } finally {
          setActionBusy(false);
          setConfirmModal(null);
        }
      },
    });
  };

  const isStudentUnread = useCallback(
    (studentId: string) =>
      unreadStudents.includes(studentId.toString()) || getPref(studentId).manualUnread,
    [unreadStudents, getPref]
  );

  // Counters for Filter Pills
  const filterCounts = useMemo(() => {
    let unread = 0;
    let pinned = 0;
    let blocked = 0;
    students.forEach((s) => {
      const p = getPref(s.id);
      if (isStudentUnread(s.id)) unread++;
      if (p.pinned) pinned++;
      if (p.blocked) blocked++;
    });
    return { unread, pinned, blocked };
  }, [students, getPref, isStudentUnread]);

  // Filtered + Sorted Student List (Pinned always on top, then latest message, then A-Z)
  const sortedStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) => {
        const p = getPref(s.id);
        const matchesQuery =
          !q ||
          s.name.toLowerCase().includes(q) ||
          (s.goal || '').toLowerCase().includes(q) ||
          (p.tag || '').toLowerCase().includes(q);
        if (!matchesQuery) return false;
        if (filterMode === 'unread') return isStudentUnread(s.id);
        if (filterMode === 'pinned') return p.pinned;
        if (filterMode === 'blocked') return p.blocked;
        return true;
      })
      .sort((a, b) => {
        const pinA = Number(getPref(a.id).pinned);
        const pinB = Number(getPref(b.id).pinned);
        if (pinA !== pinB) return pinB - pinA;

        const timeA = lastMessages[a.id]?.rawTime || '';
        const timeB = lastMessages[b.id]?.rawTime || '';
        if (timeA && !timeB) return -1;
        if (!timeA && timeB) return 1;
        if (timeA && timeB) return new Date(timeB).getTime() - new Date(timeA).getTime();
        return a.name.localeCompare(b.name);
      });
  }, [students, searchQuery, filterMode, lastMessages, getPref, isStudentUnread]);

  const ctxStudent = contextMenu
    ? students.find((s) => s.id === contextMenu.studentId) || null
    : null;
  const ctxPref = ctxStudent ? getPref(ctxStudent.id) : DEFAULT_PREF;

  const selectedPref = selectedStudent ? getPref(selectedStudent.id) : DEFAULT_PREF;

  const handlePrivateNoteChange = (value: string) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.id;
    updateStudentPref(studentId, { note: value }, true);
    if (noteSaveTimerRef.current) clearTimeout(noteSaveTimerRef.current);
    noteSaveTimerRef.current = setTimeout(() => {
      syncPrefToSupabase(studentId, { note: value });
    }, 650);
  };

  const openWhatsAppForStudent = (student: Student) => {
    const cleanPhone = (student.phone_number || '').replace(/\D/g, '');
    if (!cleanPhone) {
      showToast('⚠️ Este aluno não possui telefone cadastrado.');
      return;
    }
    const formatted = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    window.open(`https://wa.me/${formatted}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      ref={containerRef}
      className="h-full min-h-[540px] flex rounded-2xl bg-surface-container border border-surface-highest/50 overflow-hidden shadow-2xl animate-fade-in relative"
    >
      {/* LEFT COLUMN: CONTACTS */}
      <aside
        style={{
          width: typeof window !== 'undefined' && window.innerWidth >= 768 ? sidebarWidth : '100%',
        }}
        className={`${
          selectedStudent ? 'hidden md:flex' : 'flex'
        } shrink-0 border-r border-surface-highest/50 flex-col bg-surface/60`}
      >
        {/* Contacts Header */}
        <div className="p-4 border-b border-surface-highest/50 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white leading-tight">Central de Conversas</h2>
                <span className="text-[11px] text-zinc-400">Botão direito ou ⋮ p/ opções</span>
              </div>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-primary/15 text-primary tabular-nums">
              {students.length}
            </span>
          </div>

          {/* Search */}
          <div className="flex items-center bg-surface-high border border-surface-highest/70 px-3 py-2 rounded-xl focus-within:border-primary/50 transition-all">
            <Search className="w-3.5 h-3.5 text-zinc-400 mr-2 shrink-0" />
            <input
              type="text"
              placeholder="Buscar aluno, objetivo ou tag..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent border-none outline-none text-xs w-full text-white placeholder-zinc-500"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Todos' },
                {
                  id: 'unread',
                  label: `Não lidos${filterCounts.unread ? ` (${filterCounts.unread})` : ''}`,
                },
                {
                  id: 'pinned',
                  label: `Fixados${filterCounts.pinned ? ` (${filterCounts.pinned})` : ''}`,
                },
                {
                  id: 'blocked',
                  label: `Bloqueados${filterCounts.blocked ? ` (${filterCounts.blocked})` : ''}`,
                },
              ] as Array<{ id: FilterMode; label: string }>
            ).map((pill) => {
              const active = filterMode === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilterMode(pill.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors ${
                    active
                      ? 'bg-primary/15 text-primary font-semibold border border-primary/30'
                      : 'bg-surface-high text-zinc-400 hover:text-white border border-transparent font-medium'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Contact List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-none">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-zinc-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span className="text-[11px] font-medium">Carregando conversas...</span>
            </div>
          ) : sortedStudents.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">
              Nenhuma conversa encontrada neste filtro.
            </div>
          ) : (
            sortedStudents.map((student) => {
              const isSelected = selectedStudent?.id === student.id;
              const pref = getPref(student.id);
              const hasUnread = isStudentUnread(student.id);
              const preview = lastMessages[student.id];
              const initials =
                student.name
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase())
                  .join('') || 'AL';

              return (
                <div
                  key={student.id}
                  onContextMenu={(e) => openContextMenu(e, student.id)}
                  onClick={() => {
                    setSelectedStudent(student);
                    setQuickChatStudent(null);
                    if (pref.manualUnread) {
                      updateStudentPref(student.id, { manualUnread: false }, true);
                    }
                  }}
                  className={`group p-2.5 rounded-xl flex items-center gap-3 cursor-pointer transition-all select-none relative border ${
                    isSelected
                      ? 'bg-primary/10 border-primary/35'
                      : 'border-transparent hover:bg-surface-high/60'
                  } ${pref.blocked ? 'opacity-75' : ''}`}
                >
                  {/* Avatar Wrapper (NO overflow-hidden here so status dot is 100% visible!) */}
                  <div className="relative shrink-0">
                    <div
                      className={`w-11 h-11 rounded-full overflow-hidden border flex items-center justify-center bg-surface-high ${
                        isSelected ? 'border-primary' : 'border-surface-highest'
                      }`}
                    >
                      {student.photo_avatar_url ? (
                        <img
                          src={student.photo_avatar_url}
                          alt={student.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-bold text-primary">{initials}</span>
                      )}
                    </div>
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-surface-container ${
                        pref.blocked ? 'bg-red-500' : 'bg-emerald-500'
                      }`}
                      title={pref.blocked ? 'Bloqueado no chat' : 'Online'}
                    />
                  </div>

                  {/* Contact Text */}
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1 min-w-0">
                        <h4
                          className={`text-xs sm:text-[13px] font-semibold truncate ${
                            isSelected ? 'text-primary' : 'text-white'
                          }`}
                        >
                          {student.name}
                        </h4>
                        {pref.pinned && (
                          <Pin className="w-3 h-3 text-primary shrink-0" />
                        )}
                        {pref.muted && (
                          <BellOff className="w-3 h-3 text-zinc-400 shrink-0" />
                        )}
                      </div>
                      {preview && (
                        <span className="text-[10px] text-zinc-400 shrink-0 font-mono tabular-nums">
                          {preview.time}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-[11px] text-zinc-400 truncate">
                        {preview ? preview.text : 'Sem mensagens ainda'}
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        {hasUnread && (
                          <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0 shadow-[0_0_8px_rgba(239,68,68,0.75)]" />
                        )}
                        <button
                          type="button"
                          onClick={(e) => openContextMenu(e, student.id)}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-6 h-6 rounded-lg bg-surface-high hover:bg-surface-highest text-zinc-300 hover:text-white flex items-center justify-center transition-opacity"
                          title="Mais opções (ou clique com botão direito)"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {(pref.tag || pref.blocked) && (
                      <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                        {pref.tag && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-high text-primary font-medium">
                            🏷️ {pref.tag}
                          </span>
                        )}
                        {pref.blocked && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 font-semibold">
                            Bloqueado
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Resizable Splitter (Desktop) */}
      <div
        onMouseDown={(e) => {
          e.preventDefault();
          setIsResizing(true);
        }}
        className="hidden md:block w-1 hover:w-1.5 hover:bg-primary/50 cursor-col-resize transition-all bg-surface-highest/25 self-stretch z-20 shrink-0"
      />

      {/* CENTER COLUMN: ACTIVE CHAT */}
      <div
        className={`${
          !selectedStudent ? 'hidden md:flex' : 'flex'
        } flex-1 flex-col min-w-0 bg-surface-container`}
      >
        {selectedStudent ? (
          <div className="flex-1 h-full overflow-hidden flex flex-col">
            <ChatComponent
              studentId={selectedStudent.id}
              coachId={coachId}
              senderId={coachId}
              senderName={selectedStudent.name}
              studentAvatarUrl={selectedStudent.photo_avatar_url}
              studentGoal={selectedStudent.goal}
              studentStatus={selectedStudent.status}
              studentTag={selectedPref.tag}
              isBlocked={selectedPref.blocked}
              isMuted={selectedPref.muted}
              refreshKey={chatRefreshKey}
              onBack={() => setSelectedStudent(null)}
              onToggleBlock={() => {
                const nextBlocked = !selectedPref.blocked;
                updateStudentPref(selectedStudent.id, { blocked: nextBlocked });
                showToast(
                  nextBlocked
                    ? `🚫 Chat bloqueado para ${selectedStudent.name}.`
                    : `✅ Chat desbloqueado para ${selectedStudent.name}.`
                );
              }}
              onOpenHeaderActions={(e) => openContextMenu(e, selectedStudent.id)}
              onToggleInfoDrawer={() => setInfoDrawerOpen((v) => !v)}
              infoDrawerOpen={infoDrawerOpen}
              onMessagesChanged={() => fetchLastMessages(students)}
            />
          </div>
        ) : (
          <div className="ec-chat-canvas flex-1 flex flex-col items-center justify-center text-zinc-400 gap-3 p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/25 flex items-center justify-center">
              <MessageSquare className="w-7 h-7 text-primary" />
            </div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Central de Mensagens
            </h3>
            <p className="text-xs text-zinc-400 max-w-[300px] leading-relaxed">
              Selecione um aluno na lista ao lado para conversar, exportar em 6 formatos ou clique com o{' '}
              <strong className="text-primary">botão direito</strong> para fixar, silenciar, bloquear ou gerenciar a conversa.
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20 mt-1 font-medium">
              <Sparkles className="w-3.5 h-3.5" /> Elite Coach CRM v2.3
            </div>
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: RETRACTABLE STUDENT SUMMARY DRAWER */}
      {selectedStudent && infoDrawerOpen && (
        <aside className="hidden lg:flex w-[275px] shrink-0 flex-col p-4 space-y-4 overflow-y-auto border-l border-surface-highest/50 bg-surface/60">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Resumo do Aluno
            </span>
            <button
              type="button"
              onClick={() => setInfoDrawerOpen(false)}
              className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-surface-high"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-surface-container border border-surface-highest/60 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full overflow-hidden border border-primary/40 bg-primary/10 flex items-center justify-center shrink-0">
                {selectedStudent.photo_avatar_url ? (
                  <img
                    src={selectedStudent.photo_avatar_url}
                    alt={selectedStudent.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-bold text-primary">
                    {selectedStudent.name.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">{selectedStudent.name}</div>
                <div className="text-[11px] text-zinc-400 truncate">
                  {selectedStudent.goal || 'Sem objetivo definido'} • {selectedStudent.status || 'Ativo'}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="p-2.5 rounded-xl bg-surface-high flex items-center gap-2.5">
                <Activity className="w-4 h-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] text-zinc-400">Último Protocolo</div>
                  <div className="text-xs font-semibold text-white truncate">
                    {studentSummary.latestWorkoutTitle}
                  </div>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-high flex items-center gap-2.5">
                <CreditCard className="w-4 h-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] text-zinc-400">Financeiro</div>
                  <div className="text-xs font-semibold text-white truncate">
                    {studentSummary.financialStatus}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Conversation Tags */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Tag className="w-3 h-3 text-primary" /> Etiqueta da Conversa
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CONVERSATION_TAGS.map((tag) => {
                const active = selectedPref.tag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      const nextTag = active ? '' : tag;
                      updateStudentPref(selectedStudent.id, { tag: nextTag });
                      showToast(nextTag ? `🏷️ Etiqueta "${nextTag}" aplicada.` : '🏷️ Etiqueta removida.');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-primary/15 text-primary border-primary/40'
                        : 'bg-surface-high text-zinc-400 hover:text-white border-transparent'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Private Coach Note */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <StickyNote className="w-3 h-3 text-primary" /> Anotação Privada
            </div>
            <textarea
              rows={3}
              value={selectedPref.note}
              onChange={(e) => handlePrivateNoteChange(e.target.value)}
              placeholder="Ex: Atenção ao ombro direito no supino..."
              className="w-full p-2.5 rounded-xl text-xs bg-surface-container border border-surface-highest/70 focus:border-primary/50 text-white placeholder-zinc-500 outline-none resize-none"
            />
          </div>

          {/* Quick Actions */}
          <div className="pt-2 border-t border-surface-highest/50 space-y-2">
            {onOpenStudentProfile && (
              <button
                type="button"
                onClick={() => onOpenStudentProfile(selectedStudent.id)}
                className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-primary/15 hover:bg-primary/25 text-primary border border-primary/35 flex items-center justify-center gap-1.5 transition-colors"
              >
                <User className="w-3.5 h-3.5" /> Abrir Ficha Completa
              </button>
            )}
            <button
              type="button"
              onClick={() => openWhatsAppForStudent(selectedStudent)}
              className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-surface-high hover:bg-surface-highest text-white border border-surface-highest/70 flex items-center justify-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Chamar no WhatsApp
            </button>
          </div>
        </aside>
      )}

      {/* FLOATING RIGHT-CLICK / ⋮ CONTEXT MENU */}
      {contextMenu && ctxStudent && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-[245px] rounded-2xl bg-surface-container border border-primary/40 shadow-2xl p-1.5 animate-fade-in"
        >
          <div className="px-3 py-2 mb-1 text-[11px] font-bold text-primary truncate border-b border-surface-highest/50">
            {ctxStudent.name}
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !ctxPref.pinned;
              updateStudentPref(ctxStudent.id, { pinned: next });
              setContextMenu(null);
              showToast(next ? `📌 ${ctxStudent.name} fixado no topo!` : `${ctxStudent.name} desafixado.`);
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-white hover:bg-surface-high transition-colors text-left"
          >
            <Pin className="w-3.5 h-3.5 text-primary" />
            <span>{ctxPref.pinned ? 'Desafixar conversa' : 'Fixar no topo'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !ctxPref.muted;
              updateStudentPref(ctxStudent.id, { muted: next });
              setContextMenu(null);
              showToast(next ? `🔕 Notificações silenciadas.` : `🔔 Notificações ativadas.`);
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-white hover:bg-surface-high transition-colors text-left"
          >
            {ctxPref.muted ? (
              <Bell className="w-3.5 h-3.5 text-primary" />
            ) : (
              <BellOff className="w-3.5 h-3.5 text-zinc-400" />
            )}
            <span>{ctxPref.muted ? 'Ativar notificações' : 'Silenciar notificações'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !isStudentUnread(ctxStudent.id);
              updateStudentPref(ctxStudent.id, { manualUnread: next }, true);
              setContextMenu(null);
              showToast(next ? '🔵 Marcado como não lida.' : '✓ Marcado como lida.');
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-white hover:bg-surface-high transition-colors text-left"
          >
            {isStudentUnread(ctxStudent.id) ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Circle className="w-3.5 h-3.5 text-sky-400 fill-sky-400/30" />
            )}
            <span>
              {isStudentUnread(ctxStudent.id) ? 'Marcar como lida' : 'Marcar como não lida'}
            </span>
          </button>

          {onOpenStudentProfile && (
            <button
              type="button"
              onClick={() => {
                setContextMenu(null);
                onOpenStudentProfile(ctxStudent.id);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-white hover:bg-surface-high transition-colors text-left"
            >
              <User className="w-3.5 h-3.5 text-zinc-300" />
              <span>Abrir Ficha do Aluno</span>
            </button>
          )}

          {/* Quick 6-Format Export Grid */}
          <div className="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Exportar rápido
          </div>
          <div className="grid grid-cols-3 gap-1 px-1.5 pb-1.5">
            {CHAT_EXPORT_FORMATS.map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                onClick={() => handleQuickExportStudent(ctxStudent.id, fmt.id)}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition-transform active:scale-95 ${fmt.badgeStyle}`}
                title={fmt.label}
              >
                {fmt.badge}
              </button>
            ))}
          </div>

          <div className="my-1 border-t border-surface-highest/50" />

          <button
            type="button"
            onClick={() => handleClearMessages(ctxStudent)}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-white hover:bg-surface-high transition-colors text-left"
          >
            <Eraser className="w-3.5 h-3.5 text-zinc-400" />
            <span>Limpar mensagens</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !ctxPref.blocked;
              updateStudentPref(ctxStudent.id, { blocked: next });
              setContextMenu(null);
              showToast(
                next
                  ? `🚫 Chat bloqueado para ${ctxStudent.name}.`
                  : `✅ Chat desbloqueado para ${ctxStudent.name}.`
              );
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors text-left"
          >
            <Ban className="w-3.5 h-3.5" />
            <span>{ctxPref.blocked ? 'Desbloquear chat' : 'Bloquear aluno no chat'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleDeleteConversation(ctxStudent)}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors text-left"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Excluir conversa</span>
          </button>
        </div>
      )}

      {/* CONFIRMATION MODAL */}
      {confirmModal && (
        <div
          onClick={() => !actionBusy && setConfirmModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-surface-container border border-primary/40 p-5 space-y-4 shadow-2xl animate-fade-in"
          >
            <div>
              <h4 className="text-sm font-bold text-white">{confirmModal.title}</h4>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{confirmModal.message}</p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => setConfirmModal(null)}
                className="px-3.5 py-2 rounded-xl bg-surface-high text-xs font-semibold text-white hover:bg-surface-highest"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => confirmModal.onConfirm()}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold text-white flex items-center gap-1.5"
              >
                {actionBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-surface-container border border-primary/40 text-xs font-semibold text-white shadow-2xl animate-fade-in">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

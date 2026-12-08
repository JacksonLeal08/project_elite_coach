'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from '../utils/supabase';
import {
  Send,
  MessageSquare,
  Loader2,
  Download,
  ChevronDown,
  Search,
  Zap,
  Settings,
  Info,
  Ban,
  Image as ImageIcon,
  Mic,
  Star,
  Sparkles,
  CornerUpLeft,
  Edit2,
  Trash2,
  X,
  ChevronLeft,
  CheckCheck,
  BellOff,
  Plus,
} from 'lucide-react';
import {
  CHAT_EXPORT_FORMATS,
  ChatExportFormat,
  exportChatConversation,
} from '../utils/chatExport';

interface ChatComponentProps {
  studentId: string;
  coachId: string;
  senderId: string;
  senderName: string;
  studentAvatarUrl?: string;
  studentGoal?: string;
  studentStatus?: string;
  studentTag?: string;
  isPublic?: boolean;
  isBlocked?: boolean;
  isMuted?: boolean;
  refreshKey?: number;
  onBack?: () => void;
  onToggleBlock?: () => void;
  onOpenHeaderActions?: (e: React.MouseEvent) => void;
  onToggleInfoDrawer?: () => void;
  infoDrawerOpen?: boolean;
  onMessagesChanged?: () => void;
}

interface Message {
  id: string;
  created_at: string;
  room_id: string;
  sender_id: string;
  message: string;
  read: boolean;
  message_type?: 'text' | 'image' | 'audio';
  reactions?: Record<string, string[]>;
  reply_to_id?: string | null;
  is_edited?: boolean;
  deleted_for_everyone?: boolean;
}

interface QuickReply {
  id: string;
  title: string;
  icon: string;
  text: string;
}

const DEFAULT_QUICK_REPLIES: QuickReply[] = [
  {
    id: 'workout_updated',
    icon: '🏋️',
    title: 'Treino atualizado no Portal',
    text: 'Excelente execução! Seu protocolo desta semana já está atualizado no Portal do Aluno. 💪',
  },
  {
    id: 'weekly_checkin',
    icon: '📸',
    title: 'Solicitar Check-in Semanal',
    text: 'Lembrete de check-in semanal! Envie seu peso em jejum e um breve feedback de energia e sono. 📊',
  },
  {
    id: 'post_workout',
    icon: '🔥',
    title: 'Feedback Pós-Treino',
    text: 'Parabéns pela constância! Como sentiu a carga e a recuperação muscular no treino de hoje? 🔥',
  },
  {
    id: 'eval_reminder',
    icon: '📅',
    title: 'Lembrete de Avaliação',
    text: 'Sua avaliação física está chegando! Lembre-se de evitar treinos intensos 12h antes para uma medição precisa. 📅',
  },
  {
    id: 'hydration_rest',
    icon: '💧',
    title: 'Hidratação e Recuperação',
    text: 'Capriche na hidratação e no sono hoje — a evolução acontece na recuperação! 💧✨',
  },
];

const QUICK_REPLIES_STORAGE_KEY = 'elite_coach_chat_quick_replies_v1';

function PremiumAudioPlayer({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);

    if (audio.duration && !isNaN(audio.duration)) {
      setDuration(audio.duration);
    }

    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
    };
  }, [src]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.error('Erro ao tocar áudio:', err));
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const val = parseFloat(e.target.value);
    audio.currentTime = val;
    setCurrentTime(val);
  };

  const formatTime = (time: number) => {
    if (isNaN(time) || !isFinite(time)) return '0:00';
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="flex items-center gap-3 bg-surface-high border border-surface-highest/60 rounded-xl px-4 py-2.5 w-[260px] max-w-full shadow-md select-none text-white my-1">
      <audio ref={audioRef} src={src} preload="metadata" />
      <button
        type="button"
        onClick={togglePlay}
        className="w-8 h-8 rounded-full bg-primary hover:scale-105 active:scale-95 transition-all flex items-center justify-center text-black shrink-0 shadow-md"
      >
        {isPlaying ? (
          <span className="flex items-center gap-0.5 justify-center">
            <span className="w-1 h-3 bg-current rounded-sm" />
            <span className="w-1 h-3 bg-current rounded-sm" />
          </span>
        ) : (
          <svg className="w-3.5 h-3.5 fill-current ml-0.5" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>

      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <div className="flex items-center gap-1.5 h-3 relative">
          <input
            type="range"
            min="0"
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="w-full accent-primary h-1 bg-surface-highest rounded-lg appearance-none cursor-pointer range-sm"
          />
        </div>
        <div className="flex justify-between items-center text-[9px] text-zinc-400 font-mono">
          <span>{formatTime(currentTime)}</span>
          <div className="flex items-center gap-1">
            <Mic className="w-2.5 h-2.5 text-primary" />
            <span>Áudio ({formatTime(duration)})</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function renderHighlightedText(text: string, query: string) {
  if (!query.trim()) return text;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === query.trim().toLowerCase() ? (
      <mark key={idx} className="bg-primary/40 text-inherit px-0.5 rounded">
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export default function ChatComponent({
  studentId,
  coachId,
  senderId,
  senderName,
  studentAvatarUrl,
  studentGoal,
  studentStatus,
  studentTag,
  isPublic = false,
  isBlocked: isBlockedProp,
  isMuted = false,
  refreshKey = 0,
  onBack,
  onToggleBlock,
  onOpenHeaderActions,
  onToggleInfoDrawer,
  infoDrawerOpen = false,
  onMessagesChanged,
}: ChatComponentProps) {
  const isCoachView = senderId === coachId && !isPublic;

  const [roomId, setRoomId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Room metadata states
  const [chatRating, setChatRating] = useState<number | null>(null);
  const [chatFeedback, setChatFeedback] = useState<string | null>(null);
  const [dbBlocked, setDbBlocked] = useState(false);

  // Audio & attachments
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reply, Edit, Local Delete
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [localDeletedIds, setLocalDeletedIds] = useState<string[]>([]);
  const [activeDeleteMenuId, setActiveDeleteMenuId] = useState<string | null>(null);
  const [activeActionMsgId, setActiveActionMsgId] = useState<string | null>(null);

  // New v2.3 features: In-chat search, Multi-format export, Quick Replies, Toast
  const [showInChatSearch, setShowInChatSearch] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<ChatExportFormat | null>(null);
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>(DEFAULT_QUICK_REPLIES);
  const [addingQuickReply, setAddingQuickReply] = useState(false);
  const [newQuickTitle, setNewQuickTitle] = useState('');
  const [newQuickText, setNewQuickText] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isBlocked = typeof isBlockedProp === 'boolean' ? isBlockedProp : dbBlocked;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // Load saved quick replies & local deleted IDs
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedDel = localStorage.getItem(`deleted_chat_msgs_${senderId}`);
      if (savedDel) setLocalDeletedIds(JSON.parse(savedDel));

      const savedQuick = localStorage.getItem(QUICK_REPLIES_STORAGE_KEY);
      if (savedQuick) {
        const parsed = JSON.parse(savedQuick);
        if (Array.isArray(parsed) && parsed.length > 0) setQuickReplies(parsed);
      }
    } catch {
      // ignore malformed localStorage
    }
  }, [senderId]);

  // Close popovers on outside click
  useEffect(() => {
    const closeMenus = () => {
      setShowExportMenu(false);
      setShowQuickReplies(false);
    };
    window.addEventListener('click', closeMenus);
    return () => window.removeEventListener('click', closeMenus);
  }, []);

  const handleSaveCustomQuickReply = () => {
    const title = newQuickTitle.trim();
    const text = newQuickText.trim();
    if (!title || !text) return;
    const updated: QuickReply[] = [
      ...quickReplies,
      { id: `custom_${Date.now()}`, icon: '⚡', title, text },
    ];
    setQuickReplies(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem(QUICK_REPLIES_STORAGE_KEY, JSON.stringify(updated));
    }
    setNewQuickTitle('');
    setNewQuickText('');
    setAddingQuickReply(false);
    showToast('⚡ Resposta rápida salva!');
  };

  const handleDeleteLocal = (msgId: string) => {
    const updated = [...localDeletedIds, msgId];
    setLocalDeletedIds(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem(`deleted_chat_msgs_${senderId}`, JSON.stringify(updated));
    }
  };

  const handleDeleteForEveryone = async (msgId: string) => {
    try {
      const { error } = await supabase
        .from('chat_messages')
        .update({
          deleted_for_everyone: true,
          message: '🚫 Esta mensagem foi apagada',
        })
        .eq('id', msgId);

      if (error) throw error;

      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId ? { ...m, deleted_for_everyone: true, message: '🚫 Esta mensagem foi apagada' } : m
        )
      );
      onMessagesChanged?.();
    } catch (err) {
      console.error('Erro ao apagar mensagem:', err);
    }
  };

  const playNotificationSound = () => {
    if (isMuted) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // ignore audio autoplay restriction
    }
  };

  // 1. Initialize Chat Room (graceful fallback if is_blocked column hasn't been migrated yet)
  useEffect(() => {
    const initChatRoom = async () => {
      if (!studentId || !coachId) return;
      setLoading(true);
      setRoomId(null);
      setReplyingTo(null);
      setEditingMessage(null);
      setInChatQuery('');
      setShowInChatSearch(false);

      try {
        let data: any = null;
        const primaryRes = await supabase
          .from('chat_rooms')
          .select('id, rating, rating_feedback, is_blocked')
          .eq('student_id', studentId)
          .eq('coach_id', coachId)
          .maybeSingle();

        if (primaryRes.error) {
          // Graceful fallback if supabase_chat_upgrade.sql hasn't been applied yet
          const fallbackRes = await supabase
            .from('chat_rooms')
            .select('id, rating, rating_feedback')
            .eq('student_id', studentId)
            .eq('coach_id', coachId)
            .maybeSingle();
          if (fallbackRes.error) throw fallbackRes.error;
          data = fallbackRes.data;
        } else {
          data = primaryRes.data;
        }

        if (data) {
          setRoomId(data.id);
          setChatRating(data.rating ?? null);
          setChatFeedback(data.rating_feedback ?? null);
          setDbBlocked(Boolean(data.is_blocked));
        } else {
          const { data: newRoom, error: createError } = await supabase
            .from('chat_rooms')
            .insert({ student_id: studentId, coach_id: coachId })
            .select('id')
            .single();

          if (createError) throw createError;
          if (newRoom) {
            setRoomId(newRoom.id);
            setChatRating(null);
            setChatFeedback(null);
            setDbBlocked(false);
          }
        }
      } catch (err) {
        console.error('Erro ao inicializar sala de chat:', err);
        setLoading(false);
      }
    };

    initChatRoom();
  }, [studentId, coachId, refreshKey]);

  // 2. Fetch Messages & Subscribe to Realtime
  useEffect(() => {
    if (!roomId) return;

    const fetchMessages = async () => {
      try {
        const { data, error } = await supabase
          .from('chat_messages')
          .select('*')
          .eq('room_id', roomId)
          .order('created_at', { ascending: true });

        if (error) throw error;
        setMessages(data || []);

        const unreadMsgs = (data || []).filter((m) => m.sender_id !== senderId && !m.read);
        if (unreadMsgs.length > 0) {
          await supabase
            .from('chat_messages')
            .update({ read: true })
            .in(
              'id',
              unreadMsgs.map((m) => m.id)
            );
        }
      } catch (err) {
        console.error('Erro ao carregar mensagens:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();

    const channel = supabase
      .channel(`chat:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_messages',
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldRow = payload.old as { id?: string; room_id?: string };
            if (oldRow?.id) {
              setMessages((prev) => prev.filter((m) => m.id !== oldRow.id));
            }
            return;
          }

          const newMsg = payload.new as Message;
          if (newMsg && newMsg.room_id === roomId) {
            if (payload.eventType === 'INSERT') {
              setMessages((prev) => {
                if (prev.some((m) => m.id === newMsg.id)) return prev;
                if (newMsg.sender_id !== senderId) {
                  playNotificationSound();
                  supabase.from('chat_messages').update({ read: true }).eq('id', newMsg.id).then();
                }
                return [...prev, newMsg];
              });
              onMessagesChanged?.();
            } else if (payload.eventType === 'UPDATE') {
              setMessages((prev) => prev.map((m) => (m.id === newMsg.id ? newMsg : m)));
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, refreshKey]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // 3. Audio Recording
  const startRecording = async () => {
    if (isBlocked) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());

        try {
          const fileName = `${roomId}/voice_${Date.now()}.webm`;
          const { data, error } = await supabase.storage
            .from('chat-attachments')
            .upload(fileName, audioBlob, { contentType: 'audio/webm' });

          if (!error && data) {
            const {
              data: { publicUrl },
            } = supabase.storage.from('chat-attachments').getPublicUrl(fileName);
            await sendAttachmentMessage(publicUrl, 'audio');
            return;
          }
        } catch {
          // fallback to base64
        }

        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          sendAttachmentMessage(reader.result as string, 'audio');
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Erro ao acessar microfone:', err);
      showToast('⚠️ Não foi possível acessar o microfone. Verifique as permissões.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  // 4. Image Upload
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !roomId || sending || isBlocked) return;

    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Selecione uma imagem válida.');
      return;
    }

    setSending(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${roomId}/img_${Date.now()}.${fileExt}`;
      const { data, error } = await supabase.storage.from('chat-attachments').upload(fileName, file);

      if (!error && data) {
        const {
          data: { publicUrl },
        } = supabase.storage.from('chat-attachments').getPublicUrl(fileName);
        await sendAttachmentMessage(publicUrl, 'image');
        setSending(false);
        return;
      }
    } catch {
      // fallback to base64
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = async () => {
      await sendAttachmentMessage(reader.result as string, 'image');
      setSending(false);
    };
  };

  const triggerChatNotification = async () => {
    try {
      const { data: existingNotif } = await supabase
        .from('notifications')
        .select('id')
        .eq('title', 'Nova Mensagem no Chat')
        .eq('read', false)
        .limit(1);

      if (!existingNotif || existingNotif.length === 0) {
        await supabase.from('notifications').insert([
          {
            title: 'Nova Mensagem no Chat',
            message: `Você recebeu uma nova mensagem no chat de ${senderName}.`,
            type: 'chat',
            read: false,
          },
        ]);
      }
    } catch (err) {
      console.error('Erro ao acionar notificação de chat:', err);
    }
  };

  const sendAttachmentMessage = async (urlOrData: string, type: 'image' | 'audio') => {
    if (!roomId || isBlocked) return;
    try {
      const { error } = await supabase.from('chat_messages').insert({
        room_id: roomId,
        sender_id: senderId,
        message: urlOrData,
        message_type: type,
      });
      if (!error) {
        await triggerChatNotification();
        onMessagesChanged?.();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 5. Send / Edit Text Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !roomId || sending || isBlocked) return;

    setSending(true);
    const text = newMessage.trim();
    setNewMessage('');

    try {
      if (editingMessage) {
        const { error } = await supabase
          .from('chat_messages')
          .update({ message: text, is_edited: true })
          .eq('id', editingMessage.id);

        if (error) throw error;
        setMessages((prev) =>
          prev.map((m) => (m.id === editingMessage.id ? { ...m, message: text, is_edited: true } : m))
        );
        setEditingMessage(null);
      } else {
        const insertPayload: any = {
          room_id: roomId,
          sender_id: senderId,
          message: text,
          message_type: 'text',
        };
        if (replyingTo) insertPayload.reply_to_id = replyingTo.id;

        const { error } = await supabase.from('chat_messages').insert(insertPayload);
        if (error) throw error;
        await triggerChatNotification();
        setReplyingTo(null);
        onMessagesChanged?.();
      }
    } catch (err) {
      console.error('Erro ao enviar mensagem:', err);
      setNewMessage(text);
    } finally {
      setSending(false);
    }
  };

  // 6. Reactions
  const handleAddReaction = async (msgId: string, emoji: string) => {
    try {
      const msg = messages.find((m) => m.id === msgId);
      if (!msg) return;

      const currentReactions = msg.reactions || {};
      const usersReacted = currentReactions[emoji] || [];
      const updatedUsers = usersReacted.includes(senderId)
        ? usersReacted.filter((uid) => uid !== senderId)
        : [...usersReacted, senderId];

      const updatedReactions = { ...currentReactions };
      if (updatedUsers.length === 0) delete updatedReactions[emoji];
      else updatedReactions[emoji] = updatedUsers;

      const { error } = await supabase
        .from('chat_messages')
        .update({ reactions: updatedReactions })
        .eq('id', msgId);

      if (error) throw error;
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, reactions: updatedReactions } : m))
      );
    } catch (err) {
      console.error('Erro ao adicionar reação:', err);
    }
  };

  // 7. Multi-Format Export
  const handleExportFormat = async (format: ChatExportFormat) => {
    setShowExportMenu(false);
    setExportingFormat(format);
    try {
      const visibleMsgs = messages.filter((m) => !localDeletedIds.includes(m.id));
      const filename = await exportChatConversation(format, {
        studentName: senderName,
        studentGoal,
        studentStatus,
        studentTag,
        coachId,
        messages: visibleMsgs,
      });
      showToast(`📥 Exportado: ${filename}`);
    } catch (err) {
      console.error('Erro ao exportar conversa:', err);
      showToast('⚠️ Erro ao gerar arquivo de exportação.');
    } finally {
      setExportingFormat(null);
    }
  };

  const isImageMessage = (msg: Message) => {
    if (msg.message_type === 'image') return true;
    if (msg.message_type === 'audio') return false;
    const text = msg.message || '';
    if (text.startsWith('data:image/')) return true;
    if (text.startsWith('data:audio/')) return false;
    const lowerText = text.toLowerCase();
    if (
      lowerText.endsWith('.webm') ||
      lowerText.endsWith('.wav') ||
      lowerText.endsWith('.mp3') ||
      lowerText.endsWith('.ogg') ||
      lowerText.endsWith('.m4a') ||
      lowerText.includes('audio') ||
      lowerText.includes('chat-audio')
    ) {
      return false;
    }
    return (
      text.startsWith('http') &&
      (lowerText.endsWith('.png') ||
        lowerText.endsWith('.jpg') ||
        lowerText.endsWith('.jpeg') ||
        lowerText.endsWith('.gif') ||
        lowerText.endsWith('.webp') ||
        text.includes('/chat-attachments/'))
    );
  };

  const isAudioMessage = (msg: Message) => {
    if (msg.message_type === 'audio') return true;
    const text = msg.message || '';
    if (text.startsWith('data:audio/')) return true;
    const lowerText = text.toLowerCase();
    return (
      text.startsWith('http') &&
      (lowerText.endsWith('.webm') ||
        lowerText.endsWith('.wav') ||
        lowerText.endsWith('.mp3') ||
        lowerText.endsWith('.ogg') ||
        lowerText.endsWith('.m4a') ||
        lowerText.includes('audio') ||
        lowerText.includes('chat-audio'))
    );
  };

  const visibleMessages = useMemo(
    () => messages.filter((m) => !localDeletedIds.includes(m.id)),
    [messages, localDeletedIds]
  );

  const searchMatchesCount = useMemo(() => {
    if (!inChatQuery.trim()) return 0;
    const q = inChatQuery.trim().toLowerCase();
    return visibleMessages.filter(
      (m) => !isImageMessage(m) && !isAudioMessage(m) && m.message.toLowerCase().includes(q)
    ).length;
  }, [visibleMessages, inChatQuery]);

  const initials = senderName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'AL';

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-16 text-zinc-400 gap-2.5">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
        <span className="text-xs font-medium">Carregando conversa...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-surface-container select-none relative">
      {/* Rich Quiet Luxury Chat Header */}
      <div className="bg-surface-container border-b border-surface-highest/50 px-4 py-3 flex justify-between items-center gap-3 shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="md:hidden p-1.5 hover:bg-surface-high rounded-xl text-zinc-400 hover:text-white transition-colors shrink-0"
              title="Voltar para lista"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          {/* Avatar with external visible Online/Blocked Dot */}
          <div className="relative shrink-0">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-primary/35 bg-primary/10 flex items-center justify-center">
              {studentAvatarUrl ? (
                <img src={studentAvatarUrl} alt={senderName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-bold text-primary">{initials}</span>
              )}
            </div>
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-surface-container ${
                isBlocked ? 'bg-red-500' : 'bg-emerald-500'
              }`}
              title={isBlocked ? 'Chat bloqueado' : 'Online'}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-white truncate max-w-[180px] sm:max-w-[260px]">
                {senderName}
              </span>
              {studentGoal && (
                <span className="hidden sm:inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-md bg-primary/15 text-primary border border-primary/20">
                  {studentGoal}
                </span>
              )}
              {isMuted && (
                <span
                  className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md bg-surface-high text-zinc-400"
                  title="Notificações silenciadas"
                >
                  <BellOff className="w-2.5 h-2.5" />
                </span>
              )}
              {chatRating && (
                <span
                  className="hidden lg:inline-flex items-center gap-1 bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md text-[10px] text-primary font-semibold"
                  title={chatFeedback || 'Avaliação do atendimento'}
                >
                  <Star className="w-2.5 h-2.5 fill-current" /> {chatRating}.0
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 mt-0.5">
              {isBlocked ? (
                <span className="text-red-400 font-medium">Chat bloqueado</span>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                  <span>Online • Tempo real ativo</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Header Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* In-chat Search Toggle */}
          <button
            type="button"
            onClick={() => {
              setShowInChatSearch((prev) => {
                if (prev) setInChatQuery('');
                return !prev;
              });
            }}
            className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
              showInChatSearch
                ? 'bg-primary/15 border-primary/40 text-primary'
                : 'bg-surface-high border-surface-highest/60 text-zinc-400 hover:text-white'
            }`}
            title="Buscar dentro da conversa"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          {/* Multi-Format Export Dropdown */}
          {isCoachView && (
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowQuickReplies(false);
                  setShowExportMenu((prev) => !prev);
                }}
                disabled={exportingFormat !== null}
                className="h-8 px-2.5 rounded-xl bg-primary/15 hover:bg-primary/25 border border-primary/35 text-primary transition-colors flex items-center gap-1.5 text-xs font-semibold"
                title="Exportar histórico em múltiplos formatos"
              >
                {exportingFormat ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Exportar</span>
                <ChevronDown className="w-3 h-3 opacity-80" />
              </button>

              {showExportMenu && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-10 z-50 w-72 rounded-2xl bg-surface-container border border-primary/35 shadow-2xl p-2 space-y-0.5 animate-fade-in"
                >
                  <div className="px-2.5 py-2 mb-1 border-b border-surface-highest/50">
                    <p className="text-xs font-bold text-primary">Exportar Conversa</p>
                    <p className="text-[11px] text-zinc-400">Escolha a extensão desejada</p>
                  </div>
                  {CHAT_EXPORT_FORMATS.map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => handleExportFormat(fmt.id)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-surface-high transition-colors text-left"
                    >
                      <span
                        className={`w-9 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0 ${fmt.badgeStyle}`}
                      >
                        {fmt.badge}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white leading-tight">{fmt.label}</div>
                        <div className="text-[10px] text-zinc-400 truncate">{fmt.description}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Header Context Menu Trigger */}
          {onOpenHeaderActions && (
            <button
              type="button"
              onClick={onOpenHeaderActions}
              className="w-8 h-8 rounded-xl bg-surface-high hover:bg-surface-highest border border-surface-highest/60 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
              title="Opções da conversa"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Student Summary Drawer Toggle */}
          {onToggleInfoDrawer && (
            <button
              type="button"
              onClick={onToggleInfoDrawer}
              className={`h-8 px-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                infoDrawerOpen
                  ? 'bg-primary/15 border-primary/40 text-primary'
                  : 'bg-surface-high border-surface-highest/60 text-zinc-400 hover:text-white'
              }`}
              title="Resumo rápido do aluno"
            >
              <Info className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Resumo</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible In-Chat Search Bar */}
      {showInChatSearch && (
        <div className="px-4 py-2 bg-surface border-b border-surface-highest/40 flex items-center gap-2 shrink-0 z-10">
          <Search className="w-3.5 h-3.5 text-primary shrink-0" />
          <input
            type="text"
            autoFocus
            value={inChatQuery}
            onChange={(e) => setInChatQuery(e.target.value)}
            placeholder="Pesquisar palavra nesta conversa..."
            className="flex-1 bg-transparent outline-none text-xs text-white placeholder-zinc-500"
          />
          {inChatQuery.trim() && (
            <span className="text-[11px] font-mono text-zinc-400 shrink-0">
              {searchMatchesCount} encontrada(s)
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setInChatQuery('');
              setShowInChatSearch(false);
            }}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-surface-high"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Blocked Conversation Warning Banner */}
      {isBlocked && (
        <div className="px-4 py-2.5 bg-red-500/10 border-b border-red-500/25 flex items-center justify-between gap-3 shrink-0 z-10">
          <div className="flex items-center gap-2 text-xs text-red-400">
            <Ban className="w-4 h-4 shrink-0" />
            <span>
              {isCoachView
                ? 'Chat bloqueado para este aluno. Novas mensagens estão temporariamente impedidas.'
                : 'Este canal de mensagens está temporariamente indisponível. Contate seu treinador.'}
            </span>
          </div>
          {isCoachView && onToggleBlock && (
            <button
              type="button"
              onClick={onToggleBlock}
              className="px-3 py-1 rounded-lg bg-surface-container border border-surface-highest text-xs font-semibold text-white hover:border-primary/50 shrink-0"
            >
              Desbloquear
            </button>
          )}
        </div>
      )}

      {/* Messages Timeline */}
      <div
        onClick={() => {
          setActiveDeleteMenuId(null);
          setActiveActionMsgId(null);
        }}
        className="ec-chat-canvas flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 min-h-[200px] scrollbar-none relative z-0"
      >
        {visibleMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 text-zinc-500 gap-2.5 text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary/70" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-white">Sem Mensagens Ainda</p>
            <p className="text-xs max-w-[240px] leading-relaxed text-zinc-400">
              Inicie a conversa abaixo ou use o botão ⚡ de Respostas Rápidas.
            </p>
          </div>
        ) : (
          visibleMessages.map((msg, idx) => {
            const isMe = msg.sender_id === senderId;
            const msgDate = new Date(msg.created_at).toLocaleDateString('pt-BR');
            const prevDate =
              idx > 0 ? new Date(visibleMessages[idx - 1].created_at).toLocaleDateString('pt-BR') : null;
            const showDatePill = idx === 0 || msgDate !== prevDate;

            return (
              <React.Fragment key={msg.id}>
                {showDatePill && (
                  <div className="flex justify-center my-1">
                    <span className="px-3 py-0.5 rounded-full text-[10px] font-medium bg-surface-container/90 border border-surface-highest/60 text-zinc-400">
                      {msgDate === new Date().toLocaleDateString('pt-BR') ? 'Hoje' : msgDate}
                    </span>
                  </div>
                )}

                <div
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveActionMsgId(activeActionMsgId === msg.id ? null : msg.id);
                  }}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[74%] rounded-2xl px-4 py-2.5 text-xs sm:text-[13px] shadow-sm relative group/msg cursor-pointer ${
                      isMe
                        ? 'ec-chat-bubble-out rounded-tr-sm'
                        : 'bg-surface-high border border-surface-highest/70 text-white rounded-tl-sm'
                    }`}
                  >
                    {/* Floating Action Bar */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute -top-9 transition-all duration-150 bg-surface-container border border-surface-highest rounded-xl p-1 shadow-2xl flex items-center gap-0.5 z-20 ${
                        activeActionMsgId === msg.id
                          ? 'opacity-100 scale-100 pointer-events-auto'
                          : 'opacity-0 pointer-events-none group-hover/msg:opacity-100 group-hover/msg:pointer-events-auto group-hover/msg:scale-100 scale-95'
                      } ${isMe ? 'right-0' : 'left-0'}`}
                    >
                      <div className="flex gap-0.5">
                        {['👍', '🔥', '💪', '❤️', '👏'].map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddReaction(msg.id, emoji);
                              setActiveActionMsgId(null);
                            }}
                            className="hover:scale-125 active:scale-95 transition-transform px-1 py-0.5 text-xs"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>

                      {!msg.deleted_for_everyone && (
                        <>
                          <div className="w-[1px] h-3.5 bg-surface-highest mx-0.5" />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReplyingTo(msg);
                              setActiveActionMsgId(null);
                              inputRef.current?.focus();
                            }}
                            className="p-1 rounded-lg hover:bg-surface-high text-zinc-300 hover:text-primary transition-colors"
                            title="Responder / Citar"
                          >
                            <CornerUpLeft className="w-3.5 h-3.5" />
                          </button>

                          {isMe && msg.message_type === 'text' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingMessage(msg);
                                setNewMessage(msg.message);
                                setReplyingTo(null);
                                setActiveActionMsgId(null);
                                inputRef.current?.focus();
                              }}
                              className="p-1 rounded-lg hover:bg-surface-high text-zinc-300 hover:text-primary transition-colors"
                              title="Editar"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <div className="relative">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveDeleteMenuId(activeDeleteMenuId === msg.id ? null : msg.id);
                              }}
                              className={`p-1 rounded-lg hover:bg-surface-high transition-colors ${
                                activeDeleteMenuId === msg.id
                                  ? 'bg-surface-high text-red-400'
                                  : 'text-zinc-300 hover:text-red-400'
                              }`}
                              title="Apagar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>

                            {activeDeleteMenuId === msg.id && (
                              <div
                                className={`absolute bottom-full mb-2 flex flex-col bg-surface-container border border-surface-highest rounded-xl shadow-2xl py-1 z-30 text-[11px] min-w-[130px] ${
                                  isMe ? 'right-0' : 'left-0'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteLocal(msg.id);
                                    setActiveDeleteMenuId(null);
                                    setActiveActionMsgId(null);
                                  }}
                                  className="px-3 py-1.5 text-left text-zinc-200 hover:bg-surface-high transition-colors"
                                >
                                  Apagar para mim
                                </button>
                                {isMe && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteForEveryone(msg.id);
                                      setActiveDeleteMenuId(null);
                                      setActiveActionMsgId(null);
                                    }}
                                    className="px-3 py-1.5 text-left text-red-400 hover:bg-red-500/10 transition-colors border-t border-surface-highest/40"
                                  >
                                    Apagar para todos
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Quoted Reply Block */}
                    {msg.reply_to_id &&
                      (() => {
                        const repliedMsg = messages.find((m) => m.id === msg.reply_to_id);
                        if (!repliedMsg) return null;
                        return (
                          <div
                            className={`mb-2 px-2.5 py-1.5 rounded-lg text-[11px] border-l-2 bg-black/15 text-left truncate max-w-full ${
                              isMe ? 'border-current/50 opacity-90' : 'border-primary text-zinc-300'
                            }`}
                          >
                            <span className="font-bold block text-[9px] uppercase tracking-wider opacity-80">
                              {repliedMsg.sender_id === senderId
                                ? 'Você'
                                : repliedMsg.sender_id === coachId
                                ? 'Treinador'
                                : senderName}
                            </span>
                            {repliedMsg.message_type === 'image'
                              ? '📷 [Imagem]'
                              : repliedMsg.message_type === 'audio'
                              ? '🎤 [Áudio]'
                              : repliedMsg.message}
                          </div>
                        );
                      })()}

                    {/* Message Body */}
                    {isImageMessage(msg) ? (
                      <a
                        href={msg.message}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block max-w-full rounded-xl overflow-hidden border border-surface-highest bg-black/40"
                      >
                        <img
                          src={msg.message}
                          alt="Imagem enviada"
                          className="max-w-full h-auto object-contain max-h-52 hover:scale-[1.02] transition-transform"
                        />
                      </a>
                    ) : isAudioMessage(msg) ? (
                      <PremiumAudioPlayer src={msg.message} />
                    ) : (
                      <p className="break-words leading-relaxed whitespace-pre-wrap">
                        {renderHighlightedText(msg.message, inChatQuery)}
                      </p>
                    )}

                    {/* Reactions + Timestamp Row */}
                    <div className="flex items-center justify-between gap-3 mt-1.5">
                      <div className="flex flex-wrap gap-1">
                        {msg.reactions &&
                          Object.entries(msg.reactions).map(([emoji, uids]) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddReaction(msg.id, emoji);
                              }}
                              className={`px-1.5 py-0.5 rounded-full text-[10px] border flex items-center gap-1 transition-all ${
                                isMe
                                  ? 'bg-black/20 border-black/15 text-white'
                                  : uids.includes(senderId)
                                  ? 'bg-primary/20 border-primary/50 text-primary'
                                  : 'bg-surface border-surface-highest text-zinc-300'
                              }`}
                            >
                              <span>{emoji}</span>
                              <span className="font-mono text-[9px]">{uids.length}</span>
                            </button>
                          ))}
                      </div>

                      <span
                        className={`text-[10px] font-mono inline-flex items-center gap-1 shrink-0 ${
                          isMe ? 'ec-bubble-meta' : 'text-zinc-400'
                        }`}
                      >
                        {msg.is_edited && !msg.deleted_for_everyone && (
                          <span className="italic">(editada)</span>
                        )}
                        {new Date(msg.created_at).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {isMe && <CheckCheck className="w-3 h-3 opacity-80" />}
                      </span>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Modern Composer Bar */}
      <form
        onSubmit={handleSendMessage}
        className="p-3 bg-surface-container border-t border-surface-highest/50 flex flex-col gap-2 relative shrink-0"
      >
        {/* Quick Replies Popover */}
        {isCoachView && showQuickReplies && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute left-3 bottom-[74px] z-40 w-[320px] max-w-[calc(100%-24px)] rounded-2xl bg-surface-container border border-primary/35 shadow-2xl p-2 space-y-1 animate-fade-in"
          >
            <div className="px-2.5 py-1.5 border-b border-surface-highest/50 flex items-center justify-between">
              <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" /> Respostas Rápidas
              </span>
              <button
                type="button"
                onClick={() => setAddingQuickReply((v) => !v)}
                className="text-[10px] font-semibold text-zinc-400 hover:text-primary flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" /> Nova
              </button>
            </div>

            {addingQuickReply && (
              <div className="p-2 rounded-xl bg-surface-high space-y-1.5 mb-1">
                <input
                  type="text"
                  value={newQuickTitle}
                  onChange={(e) => setNewQuickTitle(e.target.value)}
                  placeholder="Título curto (ex: Boas-vindas)"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-surface text-xs text-white border border-surface-highest outline-none"
                />
                <textarea
                  rows={2}
                  value={newQuickText}
                  onChange={(e) => setNewQuickText(e.target.value)}
                  placeholder="Texto completo da mensagem..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-surface text-xs text-white border border-surface-highest outline-none resize-none"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAddingQuickReply(false)}
                    className="px-2.5 py-1 rounded-lg text-[11px] text-zinc-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveCustomQuickReply}
                    className="px-2.5 py-1 rounded-lg bg-primary text-black text-[11px] font-bold"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            )}

            <div className="max-h-56 overflow-y-auto space-y-0.5 scrollbar-none">
              {quickReplies.map((qr) => (
                <button
                  key={qr.id}
                  type="button"
                  onClick={() => {
                    setNewMessage(qr.text);
                    setShowQuickReplies(false);
                    inputRef.current?.focus();
                  }}
                  className="w-full flex items-start gap-2 px-2.5 py-2 rounded-xl hover:bg-surface-high transition-colors text-left"
                >
                  <span className="text-sm shrink-0 mt-0.5">{qr.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{qr.title}</div>
                    <div className="text-[10px] text-zinc-400 truncate">{qr.text}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Reply Context Bar */}
        {replyingTo && (
          <div className="flex justify-between items-center bg-surface-high border-l-2 border-primary px-3 py-1.5 rounded-xl text-xs text-zinc-300">
            <div className="truncate text-left">
              <span className="font-bold block text-[10px] text-primary">
                Respondendo a {replyingTo.sender_id === senderId ? 'Você' : senderName}
              </span>
              <span className="text-[11px] text-zinc-400">
                {replyingTo.message_type === 'image'
                  ? '📷 Imagem'
                  : replyingTo.message_type === 'audio'
                  ? '🎤 Áudio'
                  : replyingTo.message}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setReplyingTo(null)}
              className="p-1 hover:bg-surface-highest rounded-lg text-zinc-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Edit Context Bar */}
        {editingMessage && (
          <div className="flex justify-between items-center bg-surface-high border-l-2 border-primary px-3 py-1.5 rounded-xl text-xs text-zinc-300">
            <div className="truncate text-left">
              <span className="font-bold block text-[10px] text-primary">Editando Mensagem</span>
              <span className="text-[11px] text-zinc-400">{editingMessage.message}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingMessage(null);
                setNewMessage('');
              }}
              className="p-1 hover:bg-surface-highest rounded-lg text-zinc-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex gap-1.5 items-center w-full p-1.5 rounded-2xl bg-surface-high border border-surface-highest/70 focus-within:border-primary/50 transition-colors">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="hidden"
          />

          {isCoachView && (
            <button
              type="button"
              disabled={isRecording || sending || isBlocked}
              onClick={(e) => {
                e.stopPropagation();
                setShowExportMenu(false);
                setShowQuickReplies((v) => !v);
              }}
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors disabled:opacity-35 ${
                showQuickReplies
                  ? 'bg-primary text-black'
                  : 'bg-primary/15 text-primary hover:bg-primary/25'
              }`}
              title="Respostas Rápidas do Coach"
            >
              <Zap className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            disabled={isRecording || sending || isBlocked}
            onClick={() => fileInputRef.current?.click()}
            className="w-9 h-9 rounded-xl hover:bg-surface-highest/70 text-zinc-400 hover:text-primary flex items-center justify-center transition-colors shrink-0 disabled:opacity-35"
            title="Enviar Imagem"
          >
            <ImageIcon className="w-4 h-4" />
          </button>

          {isRecording ? (
            <div className="flex-1 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2 flex items-center justify-between text-xs text-red-400">
              <span className="flex items-center gap-2 font-medium">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                Gravando áudio ({recordingTime}s)...
              </span>
              <button
                type="button"
                onClick={stopRecording}
                className="px-2.5 py-1 bg-red-500 text-white rounded-lg text-[10px] font-bold uppercase hover:bg-red-600 transition-colors"
              >
                Parar & Enviar
              </button>
            </div>
          ) : (
            <>
              <input
                ref={inputRef}
                type="text"
                disabled={isBlocked}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={
                  isBlocked
                    ? 'Desbloqueie este aluno para voltar a enviar mensagens...'
                    : isCoachView
                    ? 'Digite sua mensagem ou clique em ⚡...'
                    : 'Digite sua mensagem...'
                }
                className="flex-1 bg-transparent text-white text-xs sm:text-sm px-2 py-1.5 outline-none placeholder-zinc-500 disabled:opacity-50"
              />
              <button
                type="button"
                disabled={sending || isBlocked}
                onClick={startRecording}
                className="w-9 h-9 rounded-xl hover:bg-surface-highest/70 text-zinc-400 hover:text-primary flex items-center justify-center transition-colors shrink-0 disabled:opacity-35"
                title="Gravar Áudio"
              >
                <Mic className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            type="submit"
            disabled={!newMessage.trim() || sending || isRecording || isBlocked}
            className="w-9 h-9 shrink-0 rounded-xl bg-primary text-black flex items-center justify-center hover:opacity-90 active:scale-95 disabled:opacity-40 transition-all shadow-sm"
            title="Enviar mensagem"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </form>

      {/* Local Toast Feedback */}
      {toastMsg && (
        <div className="absolute bottom-20 right-4 z-50 px-3.5 py-2 rounded-xl bg-surface-container border border-primary/40 text-xs font-semibold text-white shadow-2xl animate-fade-in">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

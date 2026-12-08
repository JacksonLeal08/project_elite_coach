export type ChatExportFormat = 'pdf' | 'csv' | 'txt' | 'md' | 'html' | 'json';

export interface ExportableChatMessage {
  id: string;
  created_at: string;
  sender_id: string;
  message: string;
  message_type?: 'text' | 'image' | 'audio';
  reactions?: Record<string, string[]>;
  is_edited?: boolean;
  deleted_for_everyone?: boolean;
}

export interface ChatExportContext {
  studentName: string;
  studentGoal?: string;
  studentStatus?: string;
  studentTag?: string;
  coachId: string;
  messages: ExportableChatMessage[];
}

export const CHAT_EXPORT_FORMATS: Array<{
  id: ChatExportFormat;
  badge: string;
  label: string;
  description: string;
  badgeStyle: string;
}> = [
  {
    id: 'pdf',
    badge: 'PDF',
    label: 'Relatório Visual (.pdf)',
    description: 'Documento executivo formatado p/ envio ou arquivo',
    badgeStyle: 'bg-red-500/15 text-red-400',
  },
  {
    id: 'csv',
    badge: 'CSV',
    label: 'Planilha Excel (.csv)',
    description: 'Colunas Data, Hora, Remetente e Mensagem',
    badgeStyle: 'bg-emerald-500/15 text-emerald-400',
  },
  {
    id: 'txt',
    badge: 'TXT',
    label: 'Texto Simples (.txt)',
    description: 'Transcrição leve estilo WhatsApp',
    badgeStyle: 'bg-zinc-500/15 text-zinc-300',
  },
  {
    id: 'md',
    badge: 'MD',
    label: 'Markdown (.md)',
    description: 'Pronto para Notion, Obsidian ou docs',
    badgeStyle: 'bg-sky-500/15 text-sky-400',
  },
  {
    id: 'html',
    badge: 'HTML',
    label: 'Página Web (.html)',
    description: 'Abre offline no navegador c/ bolhas do chat',
    badgeStyle: 'bg-amber-500/15 text-amber-400',
  },
  {
    id: 'json',
    badge: 'JSON',
    label: 'Dados Estruturados (.json)',
    description: 'Backup técnico completo p/ auditoria',
    badgeStyle: 'bg-primary/15 text-primary',
  },
];

function formatMessageContent(msg: ExportableChatMessage): string {
  if (msg.deleted_for_everyone) return '[Mensagem apagada]';
  if (msg.message_type === 'image' || msg.message.startsWith('data:image/')) return '[Imagem anexada]';
  if (msg.message_type === 'audio' || msg.message.startsWith('data:audio/')) return '[Áudio enviado]';
  return msg.message;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadBlob(content: string | Blob, filename: string, mime?: string) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportChatConversation(
  format: ChatExportFormat,
  ctx: ChatExportContext
): Promise<string> {
  const slug = ctx.studentName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || 'aluno';

  const now = new Date();
  const dateStamp = now.toLocaleDateString('pt-BR').replace(/\//g, '-');
  const exportedAtLabel = now.toLocaleString('pt-BR');
  const filename = `chat_${slug}_${dateStamp}.${format}`;

  const normalized = ctx.messages.map((m) => {
    const dt = new Date(m.created_at);
    return {
      id: m.id,
      date: dt.toLocaleDateString('pt-BR'),
      time: dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      sender: m.sender_id === ctx.coachId ? 'Treinador' : ctx.studentName,
      isCoach: m.sender_id === ctx.coachId,
      type: m.message_type || 'text',
      text: formatMessageContent(m),
      edited: Boolean(m.is_edited),
      reactions: m.reactions || {},
    };
  });

  if (format === 'txt') {
    const lines = [
      'ELITE COACH CRM — HISTÓRICO DE CONVERSA',
      `Aluno: ${ctx.studentName}${ctx.studentGoal ? ` (${ctx.studentGoal})` : ''}`,
      `Exportado em: ${exportedAtLabel}`,
      `Total de mensagens: ${normalized.length}`,
      '------------------------------------------------------------',
      ...normalized.map((m) => `[${m.date} ${m.time}] ${m.sender}: ${m.text}${m.edited ? ' (editada)' : ''}`),
    ].join('\n');
    downloadBlob(lines, filename, 'text/plain;charset=utf-8');
    return filename;
  }

  if (format === 'csv') {
    const header = '\uFEFFData;Hora;Remetente;Tipo;Mensagem\n';
    const rows = normalized
      .map(
        (m) =>
          `${m.date};${m.time};"${m.sender.replace(/"/g, '""')}";"${m.type}";"${m.text.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`
      )
      .join('\n');
    downloadBlob(header + rows, filename, 'text/csv;charset=utf-8');
    return filename;
  }

  if (format === 'md') {
    const md = [
      `# Histórico de Conversa — ${ctx.studentName}`,
      '',
      `- **Objetivo:** ${ctx.studentGoal || 'Não informado'}`,
      `- **Status:** ${ctx.studentStatus || 'Ativo'}`,
      ctx.studentTag ? `- **Etiqueta:** ${ctx.studentTag}` : '',
      `- **Exportado em:** ${exportedAtLabel}`,
      `- **Mensagens:** ${normalized.length}`,
      '',
      '---',
      '',
      ...normalized.map(
        (m) => `**${m.isCoach ? '🏆 Treinador' : `👤 ${m.sender}`}** _(${m.date} às ${m.time})_:\n> ${m.text.replace(/\n/g, '\n> ')}\n`
      ),
    ]
      .filter((line) => line !== undefined)
      .join('\n');
    downloadBlob(md, filename, 'text/markdown;charset=utf-8');
    return filename;
  }

  if (format === 'json') {
    const payload = {
      system: 'Elite Coach CRM',
      exportedAt: now.toISOString(),
      student: {
        name: ctx.studentName,
        goal: ctx.studentGoal || null,
        status: ctx.studentStatus || null,
        tag: ctx.studentTag || null,
      },
      totalMessages: normalized.length,
      messages: normalized,
    };
    downloadBlob(JSON.stringify(payload, null, 2), filename, 'application/json;charset=utf-8');
    return filename;
  }

  if (format === 'html') {
    const htmlDoc = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Elite Coach CRM — Histórico de ${escapeHtml(ctx.studentName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f5f7f6; color: #111916; margin: 0; padding: 32px 16px; }
    .wrap { max-width: 780px; margin: 0 auto; background: #ffffff; border: 1px solid rgba(15,23,20,0.1); border-radius: 16px; overflow: hidden; box-shadow: 0 12px 32px rgba(0,0,0,0.06); }
    .hdr { background: #0f1713; color: #f3f6f4; padding: 22px 26px; border-bottom: 3px solid #d4af37; }
    .hdr h1 { margin: 0; font-size: 18px; color: #e6c866; letter-spacing: 0.4px; }
    .hdr p { margin: 6px 0 0; font-size: 12px; color: #93a59b; }
    .body { padding: 24px; display: flex; flex-direction: column; gap: 12px; }
    .row { display: flex; }
    .row.coach { justify-content: flex-end; }
    .row.student { justify-content: flex-start; }
    .bubble { max-width: 78%; padding: 12px 15px; border-radius: 14px; font-size: 13px; line-height: 1.5; white-space: pre-wrap; }
    .coach .bubble { background: #fdf8e7; border: 1px solid #d4af37; color: #111916; border-top-right-radius: 4px; }
    .student .bubble { background: #eef2f0; border: 1px solid rgba(15,23,20,0.08); color: #111916; border-top-left-radius: 4px; }
    .meta { font-size: 10px; color: #52625a; margin-top: 6px; font-weight: 600; }
    .empty { text-align: center; color: #52625a; font-size: 13px; padding: 32px 0; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hdr">
      <h1>ELITE COACH CRM — Relatório de Atendimento</h1>
      <p><strong>Aluno:</strong> ${escapeHtml(ctx.studentName)}${ctx.studentGoal ? ` • <strong>Objetivo:</strong> ${escapeHtml(ctx.studentGoal)}` : ''} • <strong>Exportado em:</strong> ${escapeHtml(exportedAtLabel)}</p>
    </div>
    <div class="body">
      ${
        normalized.length === 0
          ? '<div class="empty">Nenhuma mensagem registrada nesta conversa.</div>'
          : normalized
              .map(
                (m) => `<div class="row ${m.isCoach ? 'coach' : 'student'}">
        <div class="bubble">
          <div>${escapeHtml(m.text)}</div>
          <div class="meta">${escapeHtml(m.sender)} • ${m.date} às ${m.time}</div>
        </div>
      </div>`
              )
              .join('\n')
      }
    </div>
  </div>
</body>
</html>`;
    downloadBlob(htmlDoc, filename, 'text/html;charset=utf-8');
    return filename;
  }

  // PDF format using installed jsPDF + jspdf-autotable
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(15, 23, 19);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.8);
  doc.line(0, 32, 210, 32);

  doc.setTextColor(230, 200, 102);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('ELITE COACH CRM — RELATÓRIO DE ATENDIMENTO', 14, 14);

  doc.setTextColor(215, 224, 219);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Aluno: ${ctx.studentName}${ctx.studentGoal ? `  |  Objetivo: ${ctx.studentGoal}` : ''}`,
    14,
    21
  );
  doc.text(
    `Exportado em: ${exportedAtLabel}  |  Mensagens: ${normalized.length}`,
    14,
    27
  );

  autoTable(doc, {
    startY: 38,
    head: [['Data / Hora', 'Remetente', 'Mensagem']],
    body:
      normalized.length > 0
        ? normalized.map((m) => [`${m.date}\n${m.time}`, m.sender, m.text])
        : [['—', '—', 'Nenhuma mensagem registrada nesta conversa.']],
    theme: 'grid',
    headStyles: {
      fillColor: [22, 34, 28],
      textColor: [230, 200, 102],
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [20, 30, 25],
      cellPadding: 3,
    },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 34, fontStyle: 'bold' },
      2: { cellWidth: 'auto' },
    },
    alternateRowStyles: {
      fillColor: [246, 248, 247],
    },
    margin: { left: 14, right: 14 },
  });

  doc.save(filename);
  return filename;
}

import { supabase } from './supabase';

export interface BackupSummary {
  success: boolean;
  message: string;
  fileName?: string;
  totalRecords?: number;
}

const BACKUP_TABLES = [
  'students',
  'anamnesis',
  'student_goals',
  'field_inspections',
  'workout_protocols',
  'student_workout_progress',
  'evaluation_schedules',
  'payments',
  'costs',
  'exercise_library',
  'system_settings',
] as const;

export async function exportFullBackupJson(): Promise<BackupSummary> {
  try {
    const exportedData: Record<string, unknown[]> = {};
    let totalRecords = 0;

    const results = await Promise.all(
      BACKUP_TABLES.map(async (table) => {
        const { data, error } = await supabase.from(table).select('*');
        if (error) {
          console.warn(`Backup warning on table ${table}:`, error.message);
          return { table, rows: [] as unknown[] };
        }
        return { table, rows: (data || []) as unknown[] };
      })
    );

    results.forEach(({ table, rows }) => {
      // Never export secret Telegram bot token in plain client backups
      const safeRows =
        table === 'system_settings'
          ? rows.filter((r: any) => r?.key !== 'telegram_bot_token')
          : rows;
      exportedData[table] = safeRows;
      totalRecords += safeRows.length;
    });

    const now = new Date();
    const dateStamp = now.toISOString().slice(0, 10);
    const timeStamp = now.toTimeString().slice(0, 5).replace(':', '-');
    const fileName = `elite-coach-backup-${dateStamp}_${timeStamp}.json`;

    const payload = {
      app: 'Elite Coach CRM',
      exported_at: now.toISOString(),
      total_records: totalRecords,
      tables: exportedData,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    return {
      success: true,
      fileName,
      totalRecords,
      message: `Backup completo baixado (${totalRecords} registros em ${BACKUP_TABLES.length} tabelas): ${fileName}`,
    };
  } catch (err: any) {
    console.error('Error exporting backup:', err);
    return {
      success: false,
      message: err?.message || 'Erro ao gerar backup dos dados.',
    };
  }
}

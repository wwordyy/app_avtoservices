export const KIND_LABEL = {
  full: 'полная',
  incremental: 'инкрементальная',
  restore: 'восстановление',
  restore_test: 'тест восстановления',
  archive: 'архивация',
};

export const STATUS_LABEL = {
  success: 'успешно',
  error: 'ошибка',
  running: 'выполняется',
};

export function formatTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('ru-RU');
}

export function downloadText(fileName, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function StatusBadge({ status }) {
  const ok = status === 'success';
  const err = status === 'error';
  const cls = ok
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
    : err
      ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>{STATUS_LABEL[status] ?? status}</span>;
}

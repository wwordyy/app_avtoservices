import { useEffect, useState } from 'react';
import DbAdminLayout from './DbAdminLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { createBackup, downloadBackup, getBackups, updateBackupSettings } from '../../api/backups.js';
import { KIND_LABEL, StatusBadge, downloadText, formatTime } from './backupLabels.jsx';

export default function BackupsPage({ user, onLogout }) {
  const [items, setItems] = useState([]);
  const [keepDays, setKeepDays] = useState(7);
  const [schedule, setSchedule] = useState({ full: 'раз в неделю', incremental: 'каждый день' });
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState('');

  async function load() {
    const data = await getBackups();
    setItems(data.items);
    setKeepDays(data.keepDays);
    setSchedule(data.schedule);
    return data;
  }

  useEffect(() => {
    load()
      .then((data) => {
        if (data?.removed) {
          setSuccess(`Удалено устаревших копий: ${data.removed}. Файлы убраны с диска.`);
        }
      })
      .catch((err) => setMessage(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function run(kind) {
    setSaving(kind);
    setMessage('');
    setSuccess('');
    try {
      await createBackup({ kind, comment });
      setComment('');
      setSuccess(kind === 'full' ? 'Полная копия создана' : 'Инкрементальная копия создана');
      await load();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving('');
    }
  }

  async function saveKeep(event) {
    event.preventDefault();
    setSaving('keep');
    setMessage('');
    setSuccess('');
    try {
      const data = await updateBackupSettings({ keepDays: Number(keepDays) });
      setKeepDays(data.keepDays);
      await load();
      setSuccess(
        data.removed
          ? `Срок сохранён. Удалено устаревших копий: ${data.removed}`
          : 'Срок хранения сохранён',
      );
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving('');
    }
  }

  async function download(item) {
    try {
      const file = await downloadBackup(item.id);
      downloadText(file.fileName, file.content);
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <DbAdminLayout user={user} onLogout={onLogout}>
      <PageHeader title="Резервные копии" />
      <Alert>{message}</Alert>
      <Alert tone="success">{success}</Alert>

      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
        Полная копия создаётся автоматически {schedule.full}, инкрементальная — {schedule.incremental}. Копии старше
        срока удаляются вместе с файлом и пропадают из списка. Последняя полная копия остаётся всегда: от неё
        восстанавливается база.
      </p>

      <form onSubmit={saveKeep} className="mb-4 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end dark:border-slate-800 dark:bg-slate-900">
        <div className="flex-1">
          <TextField
            id="keepDays"
            type="number"
            label="Хранить копии, дней"
            hint="Более старые файлы удаляются. Последняя полная копия не удаляется"
            value={keepDays}
            onChange={(e) => setKeepDays(e.target.value)}
          />
        </div>
        <Button type="submit" variant="secondary" loading={saving === 'keep'} className="w-full sm:w-auto">
          Сохранить срок
        </Button>
      </form>

      <div className="mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <TextField id="comment" label="Комментарий" hint="Необязательно" value={comment} onChange={(e) => setComment(e.target.value)} />
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={() => run('full')} loading={saving === 'full'} className="flex-1">
            Полная копия
          </Button>
          <Button variant="secondary" onClick={() => run('incremental')} loading={saving === 'incremental'} className="flex-1">
            Инкрементальная
          </Button>
        </div>
      </div>

      {loading ? (
        <Loader fullScreen={false} />
      ) : items.length === 0 ? (
        <p className="text-slate-500">Копий пока нет.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Тип</th>
                <th className="px-4 py-3 font-medium">Статус</th>
                <th className="px-4 py-3 font-medium">Файл</th>
                <th className="px-4 py-3 font-medium">Размер</th>
                <th className="px-4 py-3 font-medium">Когда</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td className="px-4 py-3">{KIND_LABEL[item.kind] ?? item.kind}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.fileName || '—'}</td>
                  <td className="px-4 py-3">{item.sizeMb != null ? `${item.sizeMb} МБ` : '—'}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatTime(item.finishedAt || item.startedAt)}</td>
                  <td className="px-4 py-3 text-right">
                    {item.status === 'success' && item.fileName && ['full', 'incremental'].includes(item.kind) && (
                      <button type="button" className="text-brand-600 hover:text-brand-700" onClick={() => download(item)}>
                        Скачать
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DbAdminLayout>
  );
}

import { useEffect, useState } from 'react';
import DbAdminLayout from './DbAdminLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import SelectField from '../../components/SelectField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { downloadArchive, getArchive, runArchive, updateArchiveSettings } from '../../api/backups.js';
import { refreshAutomationAlerts } from '../../api/automation.js';
import { StatusBadge, downloadText, formatTime } from './backupLabels.jsx';

export default function ArchivePage({ user, onLogout }) {
  const { confirm, dialog } = useConfirm();
  const [preview, setPreview] = useState(null);
  const [items, setItems] = useState([]);
  const [orderDays, setOrderDays] = useState(730);
  const [auditDays, setAuditDays] = useState(365);
  const [format, setFormat] = useState('json');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState('');

  async function load() {
    const data = await getArchive();
    setPreview(data.preview);
    setItems(data.items);
    setOrderDays(data.preview.settings.orderDays);
    setAuditDays(data.preview.settings.auditDays);
  }

  useEffect(() => {
    load()
      .catch((err) => setMessage(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function saveSettings(event) {
    event.preventDefault();
    setSaving('settings');
    setMessage('');
    setSuccess('');
    try {
      await updateArchiveSettings({ orderDays: Number(orderDays), auditDays: Number(auditDays) });
      setSuccess('Сроки архивации сохранены');
      await load();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving('');
    }
  }

  async function run() {
    const ok = await confirm(
      `Выгрузить и удалить из рабочей базы: нарядов ${preview?.orders ?? 0}, записей аудита ${preview?.audit ?? 0}? Журнал архивации пишется до удаления.`,
      { confirmLabel: 'Архивировать' },
    );
    if (!ok) return;
    setSaving('run');
    setMessage('');
    setSuccess('');
    try {
      await runArchive({ format });
      setSuccess('Архивация выполнена');
      await load();
      refreshAutomationAlerts();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving('');
    }
  }

  async function download(item) {
    try {
      const file = await downloadArchive(item.id);
      downloadText(file.fileName, file.content);
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <DbAdminLayout user={user} onLogout={onLogout}>
      <PageHeader title="Архивация" />
      <Alert>{message}</Alert>
      <Alert tone="success">{success}</Alert>
      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
        Это не резервная копия. Закрытые наряды, платежи и акты старше срока и записи аудита выгружаются в файл, затем
        удаляются из рабочей базы.
      </p>

      {loading ? (
        <Loader fullScreen={false} />
      ) : (
        <>
          <form
            onSubmit={saveSettings}
            className="mb-4 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <TextField
              id="orderDays"
              type="number"
              label="Наряды старше, дней"
              value={orderDays}
              onChange={(e) => setOrderDays(e.target.value)}
            />
            <TextField
              id="auditDays"
              type="number"
              label="Аудит старше, дней"
              value={auditDays}
              onChange={(e) => setAuditDays(e.target.value)}
            />
            <div className="flex items-end">
              <Button type="submit" variant="secondary" loading={saving === 'settings'} className="w-full">
                Сохранить сроки
              </Button>
            </div>
          </form>

          <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              К архивации: нарядов {preview?.orders ?? 0}, платежей {preview?.payments ?? 0}, записей аудита{' '}
              {preview?.audit ?? 0}.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <SelectField id="format" label="Формат файла" value={format} onChange={(e) => setFormat(e.target.value)}>
                  <option value="json">JSON</option>
                  <option value="csv">CSV</option>
                </SelectField>
              </div>
              <Button onClick={run} loading={saving === 'run'} className="w-full sm:w-auto">
                Выполнить архивацию
              </Button>
            </div>
          </div>

          {items.length === 0 ? (
            <p className="text-slate-500">Архивов пока нет.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Файл</th>
                    <th className="px-4 py-3 font-medium">Статус</th>
                    <th className="px-4 py-3 font-medium">Когда</th>
                    <th className="px-4 py-3 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                      <td className="px-4 py-3">
                        <p>{item.fileName || '—'}</p>
                        <p className="text-slate-500">{item.comment}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3">{formatTime(item.finishedAt || item.startedAt)}</td>
                      <td className="px-4 py-3 text-right">
                        {item.status === 'success' && (
                          <button type="button" className="text-brand-600" onClick={() => download(item)}>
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
        </>
      )}
      {dialog}
    </DbAdminLayout>
  );
}

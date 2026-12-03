import { useEffect, useState } from 'react';
import DbAdminLayout from './DbAdminLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import TextAreaField from '../../components/TextAreaField.jsx';
import SelectField from '../../components/SelectField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { getRestoreOptions, runRestore } from '../../api/backups.js';
import { KIND_LABEL, StatusBadge, formatTime } from './backupLabels.jsx';

const empty = { backupId: '', mode: 'full', reason: '', entity: 'work_order', entityId: '' };

export default function RestorePage({ user, onLogout }) {
  const { confirm, dialog } = useConfirm();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState('');

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function load() {
    const data = await getRestoreOptions();
    setItems(data.items.filter((item) => item.status === 'success'));
  }

  useEffect(() => {
    load()
      .catch((err) => setMessage(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event) {
    event.preventDefault();
    const selected = items.find((item) => String(item.id) === String(form.backupId));
    if (form.mode === 'full') {
      const replace = selected?.kind === 'full';
      const ok = await confirm(
        replace
          ? 'Восстановить всю базу из выбранной копии? Текущие данные будут заменены содержимым файла.'
          : 'Дополнить рабочую базу из инкрементальной копии?',
        { confirmLabel: 'Восстановить' },
      );
      if (!ok) return;
    }
    if (form.mode === 'object') {
      const ok = await confirm('Восстановить выбранный объект из копии?', { confirmLabel: 'Восстановить' });
      if (!ok) return;
    }
    setSaving(true);
    setMessage('');
    setSuccess('');
    try {
      const payload = {
        mode: form.mode,
        backupId: Number(form.backupId),
        reason: form.reason,
        entity: form.entity,
        entityId: form.entityId ? Number(form.entityId) : undefined,
      };
      await runRestore(payload);
      setSuccess('Восстановление записано в журнал');
      await load();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <DbAdminLayout user={user} onLogout={onLogout}>
      <PageHeader title="Восстановление" />
      <Alert>{message}</Alert>
      <Alert tone="success">{success}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : (
        <form onSubmit={submit} className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <SelectField id="backupId" name="backupId" label="Копия" value={form.backupId} onChange={change}>
            <option value="">Выберите копию</option>
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {KIND_LABEL[item.kind]} · {item.fileName} · {formatTime(item.finishedAt)}
              </option>
            ))}
          </SelectField>
          <SelectField
            id="mode"
            name="mode"
            label="Что сделать"
            hint={
              form.mode === 'object'
                ? 'В базу вернётся один заказ-наряд, клиент или сотрудник из выбранной копии.'
                : 'Полная копия заменяет базу целиком. Инкрементальная добавляет и обновляет записи из файла.'
            }
            value={form.mode}
            onChange={change}
          >
            <option value="full">Восстановить всю базу</option>
            <option value="object">Восстановить один объект</option>
          </SelectField>
          {form.mode === 'object' && (
            <>
              <SelectField id="entity" name="entity" label="Объект" value={form.entity} onChange={change}>
                <option value="work_order">Заказ-наряд</option>
                <option value="client">Клиент</option>
                <option value="user">Сотрудник</option>
              </SelectField>
              <TextField id="entityId" name="entityId" type="number" label="Номер объекта" value={form.entityId} onChange={change} />
            </>
          )}
          <TextAreaField
            id="reason"
            name="reason"
            label="Причина"
            value={form.reason}
            onChange={change}
            rows={3}
          />
          <Button type="submit" loading={saving} disabled={!form.backupId}>
            Запустить
          </Button>
        </form>
      )}

      {items.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3 font-medium">Копия</th>
                <th className="px-4 py-3 font-medium">Статус</th>
                <th className="px-4 py-3 font-medium">Когда</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td className="px-4 py-3">
                    {KIND_LABEL[item.kind]} · {item.fileName}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-4 py-3">{formatTime(item.finishedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {dialog}
    </DbAdminLayout>
  );
}

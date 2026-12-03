import { useEffect, useState } from 'react';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { createBay, deleteBay, getBays, updateBay } from '../../api/bays.js';
import { toFieldErrors } from '../../api/client.js';

const emptyForm = { name: '' };

function StatusBadge({ status }) {
  const busy = status === 'занят';
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs ${
        busy
          ? 'bg-brand-100 text-brand-700 dark:bg-brand-600/20 dark:text-brand-500'
          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
      }`}
    >
      {status}
    </span>
  );
}

export default function BaysPage({ user, onLogout }) {
  const { confirm, dialog } = useConfirm();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);

  async function load() {
    setMessage('');
    try {
      setItems(await getBays());
    } catch (err) {
      setMessage(err.message);
    }
  }

  useEffect(() => {
    let cancelled = false;
    getBays()
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) setMessage(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
    setMessage('');
    setOpen(true);
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({ name: item.name });
    setErrors({});
    setMessage('');
    setOpen(true);
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    try {
      if (editingId) await updateBay(editingId, form);
      else await createBay(form);
      setOpen(false);
      await load();
    } catch (err) {
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(item) {
    if (!(await confirm(`Удалить пост «${item.name}»?`, { confirmLabel: 'Удалить' }))) return;
    setMessage('');
    try {
      await deleteBay(item.id);
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Посты" backTo="/admin/directories" backLabel="Справочники">
        <Button onClick={startCreate} className="w-full sm:w-auto">
          Добавить
        </Button>
      </PageHeader>

      <Alert>{message}</Alert>

      {open && (
        <form
          onSubmit={submit}
          className="mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end dark:border-slate-800 dark:bg-slate-900"
          noValidate
        >
          <div className="flex-1">
            <TextField
              id="name"
              name="name"
              label={editingId ? 'Редактирование' : 'Новый пост'}
              value={form.name}
              onChange={(e) => setForm({ name: e.target.value })}
              error={errors.name}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" loading={saving} className="flex-1 sm:flex-none">
              Сохранить
            </Button>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} className="flex-1 sm:flex-none">
              Отмена
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <Loader fullScreen={false} />
      ) : items.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">Пока нет постов. Добавьте первый.</p>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:hidden">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold text-slate-900 dark:text-white">{item.name}</h2>
                  <StatusBadge status={item.status} />
                </div>
                <div className="mt-3 flex gap-2">
                  <Button variant="secondary" className="h-9 flex-1" onClick={() => startEdit(item)}>
                    Изменить
                  </Button>
                  <Button variant="secondary" className="h-9 flex-1" onClick={() => remove(item)}>
                    Удалить
                  </Button>
                </div>
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white sm:block dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Название</th>
                  <th className="px-4 py-3 font-medium">Статус</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="px-4 py-3 text-slate-900 dark:text-white">{item.name}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" className="mr-3 text-brand-600 hover:text-brand-700" onClick={() => startEdit(item)}>
                        Изменить
                      </button>
                      <button type="button" className="text-red-600 hover:text-red-700" onClick={() => remove(item)}>
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {dialog}
    </AppLayout>
  );
}

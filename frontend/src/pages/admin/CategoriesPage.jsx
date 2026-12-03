import { useEffect, useState } from 'react';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { createCategory, deleteCategory, getCategories, updateCategory } from '../../api/categories.js';
import { toFieldErrors } from '../../api/client.js';

const emptyForm = { name: '' };

export default function CategoriesPage({ user, onLogout }) {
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
      setItems(await getCategories());
    } catch (err) {
      setMessage(err.message);
    }
  }

  useEffect(() => {
    let cancelled = false;
    getCategories()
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
      if (editingId) await updateCategory(editingId, form);
      else await createCategory(form);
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
    if (!(await confirm(`Удалить категорию «${item.name}»?`, { confirmLabel: 'Удалить' }))) return;
    setMessage('');
    try {
      await deleteCategory(item.id);
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Категории работ" backTo="/admin/directories" backLabel="Справочники">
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
              label={editingId ? 'Редактирование' : 'Новая категория'}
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
        <p className="text-slate-500 dark:text-slate-400">Пока нет категорий. Добавьте первую.</p>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:hidden">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="font-semibold text-slate-900 dark:text-white">{item.name}</h2>
                <p className="mt-1 text-sm text-slate-500">Услуг: {item._count?.services ?? 0}</p>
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
                  <th className="px-4 py-3 font-medium">Услуг</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="px-4 py-3 text-slate-900 dark:text-white">{item.name}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item._count?.services ?? 0}</td>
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

import { useEffect, useState } from 'react';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { createSupplier, deleteSupplier, getSuppliers, updateSupplier } from '../../api/suppliers.js';
import { toFieldErrors } from '../../api/client.js';

const emptyForm = { name: '', contactName: '', phone: '' };

export default function SuppliersPage({ user, onLogout }) {
  const { confirm, dialog } = useConfirm();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function load() {
    setMessage('');
    setItems(await getSuppliers());
  }

  useEffect(() => {
    let cancelled = false;
    getSuppliers()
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

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      contactName: item.contactName ?? '',
      phone: item.phone ?? '',
    });
    setErrors({});
    setMessage('');
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    const payload = {
      name: form.name,
      contactName: form.contactName,
      phone: form.phone,
    };
    try {
      if (editingId) await updateSupplier(editingId, payload);
      else await createSupplier(payload);
      resetForm();
      await load();
    } catch (err) {
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(item) {
    if (!(await confirm(`Удалить «${item.name}»?`, { confirmLabel: 'Удалить' }))) return;
    setMessage('');
    try {
      await deleteSupplier(item.id);
      if (editingId === item.id) resetForm();
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      {dialog}
      <PageHeader title="Поставщики" backTo="/storekeeper" backLabel="Главная" />
      <Alert>{message}</Alert>

      <form
        onSubmit={submit}
        className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800 dark:bg-slate-900"
        noValidate
      >
        <TextField id="name" name="name" label="Название" value={form.name} onChange={change} error={errors.name} />
        <TextField
          id="contactName"
          name="contactName"
          label="Контакт"
          value={form.contactName}
          onChange={change}
          error={errors.contactName}
        />
        <TextField id="phone" name="phone" label="Телефон" value={form.phone} onChange={change} error={errors.phone} />
        <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
          <Button type="submit" loading={saving} className="flex-1 sm:flex-none">
            Сохранить
          </Button>
          {editingId && (
            <Button type="button" variant="secondary" onClick={resetForm} className="flex-1 sm:flex-none">
              Отмена
            </Button>
          )}
        </div>
      </form>

      {loading ? (
        <Loader fullScreen={false} />
      ) : items.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">Поставщиков пока нет.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{item.name}</p>
                <p className="text-sm text-slate-500">
                  {item.contactName || 'без контакта'}
                  {item.phone ? ` · ${item.phone}` : ''}
                </p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" className="h-9 flex-1 sm:flex-none" onClick={() => startEdit(item)}>
                  Изменить
                </Button>
                <Button type="button" variant="secondary" className="h-9 flex-1 sm:flex-none" onClick={() => remove(item)}>
                  Удалить
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </AppLayout>
  );
}

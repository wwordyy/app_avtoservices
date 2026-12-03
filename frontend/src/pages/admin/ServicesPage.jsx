import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import SelectField from '../../components/SelectField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { createService, deleteService, getServices, updateService } from '../../api/services.js';
import { getCategories } from '../../api/categories.js';
import { toFieldErrors } from '../../api/client.js';

const emptyForm = { name: '', normHours: '', price: '', categoryId: '' };

const money = (value) =>
  Number(value).toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' });

export default function ServicesPage({ user, onLogout }) {
  const { confirm, dialog } = useConfirm();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function load() {
    setMessage('');
    try {
      const [services, cats] = await Promise.all([getServices(), getCategories()]);
      setItems(services);
      setCategories(cats);
    } catch (err) {
      setMessage(err.message);
    }
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([getServices(), getCategories()])
      .then(([services, cats]) => {
        if (cancelled) return;
        setItems(services);
        setCategories(cats);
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
    setForm({ ...emptyForm, categoryId: categories[0]?.id ?? '' });
    setErrors({});
    setMessage('');
    setOpen(true);
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      normHours: String(item.normHours),
      price: String(item.price),
      categoryId: item.categoryId,
    });
    setErrors({});
    setMessage('');
    setOpen(true);
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    const payload = {
      name: form.name,
      normHours: Number(form.normHours),
      price: Number(form.price),
      categoryId: Number(form.categoryId),
    };
    try {
      if (editingId) await updateService(editingId, payload);
      else await createService(payload);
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
    if (!(await confirm(`Удалить услугу «${item.name}»?`, { confirmLabel: 'Удалить' }))) return;
    setMessage('');
    try {
      await deleteService(item.id);
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Услуги" backTo="/admin/directories" backLabel="Справочники">
        <Button onClick={startCreate} className="w-full sm:w-auto" disabled={categories.length === 0}>
          Добавить
        </Button>
      </PageHeader>

      {categories.length === 0 && !loading && (
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
          Сначала создайте{' '}
          <Link to="/admin/categories" className="font-medium text-brand-600 hover:text-brand-700">
            категорию работ
          </Link>
          .
        </p>
      )}

      <Alert>{message}</Alert>

      {open && (
        <form
          onSubmit={submit}
          className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
          noValidate
        >
          <TextField
            id="name"
            name="name"
            label="Название"
            value={form.name}
            onChange={change}
            error={errors.name}
          />
          <SelectField
            id="categoryId"
            name="categoryId"
            label="Категория"
            value={form.categoryId}
            onChange={change}
            error={errors.categoryId}
          >
            <option value="">Выберите</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </SelectField>
          <TextField
            id="normHours"
            name="normHours"
            type="number"
            step="0.01"
            min="0.01"
            label="Нормо-часы"
            value={form.normHours}
            onChange={change}
            error={errors.normHours}
          />
          <TextField
            id="price"
            name="price"
            type="number"
            step="0.01"
            min="0"
            label="Цена, ₽"
            value={form.price}
            onChange={change}
            error={errors.price}
          />
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
            <Button type="submit" loading={saving}>
              Сохранить
            </Button>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Отмена
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <Loader fullScreen={false} />
      ) : items.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">Пока нет услуг.</p>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:hidden">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="font-semibold text-slate-900 dark:text-white">{item.name}</h2>
                <p className="mt-1 text-sm text-slate-500">{item.category?.name}</p>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                  {item.normHours} ч · {money(item.price)}
                </p>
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

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Название</th>
                  <th className="px-4 py-3 font-medium">Категория</th>
                  <th className="px-4 py-3 font-medium">Нормо-часы</th>
                  <th className="px-4 py-3 font-medium">Цена</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="px-4 py-3 text-slate-900 dark:text-white">{item.name}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.category?.name}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.normHours}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{money(item.price)}</td>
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

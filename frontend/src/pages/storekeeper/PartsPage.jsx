import { useEffect, useState } from 'react';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { createPart, deletePart, getParts, refreshStorekeeperAlerts, updatePart } from '../../api/parts.js';
import { toFieldErrors } from '../../api/client.js';

const emptyForm = { article: '', name: '', unit: 'шт', stockQty: '0', minStock: '0', price: '' };

const money = (value) => Number(value).toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' });

export default function PartsPage({ user, onLogout }) {
  const { confirm, dialog } = useConfirm();
  const [items, setItems] = useState([]);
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
    setItems(await getParts());
  }

  useEffect(() => {
    let cancelled = false;
    getParts()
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
    setForm({
      article: item.article,
      name: item.name,
      unit: item.unit,
      stockQty: String(item.stockQty),
      minStock: String(item.minStock),
      price: String(item.price),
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
      article: form.article,
      name: form.name,
      unit: form.unit,
      stockQty: Number(form.stockQty),
      minStock: Number(form.minStock),
      price: Number(form.price),
    };
    try {
      if (editingId) await updatePart(editingId, payload);
      else await createPart(payload);
      setOpen(false);
      await load();
      refreshStorekeeperAlerts();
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
      await deletePart(item.id);
      await load();
      refreshStorekeeperAlerts();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      {dialog}
      <PageHeader title="Запчасти" backTo="/storekeeper" backLabel="Главная">
        <Button onClick={startCreate} className="w-full sm:w-auto">
          Добавить
        </Button>
      </PageHeader>
      <Alert>{message}</Alert>

      {open && (
        <form
          onSubmit={submit}
          className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800 dark:bg-slate-900"
          noValidate
        >
          <TextField id="article" name="article" label="Артикул" value={form.article} onChange={change} error={errors.article} />
          <TextField id="name" name="name" label="Название" value={form.name} onChange={change} error={errors.name} />
          <TextField id="unit" name="unit" label="Ед." value={form.unit} onChange={change} error={errors.unit} />
          <TextField id="stockQty" name="stockQty" type="number" min="0" label="Остаток" value={form.stockQty} onChange={change} error={errors.stockQty} />
          <TextField id="minStock" name="minStock" type="number" min="0" label="Минимум" value={form.minStock} onChange={change} error={errors.minStock} />
          <TextField id="price" name="price" type="number" min="0" step="0.01" label="Цена" value={form.price} onChange={change} error={errors.price} />
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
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
        <p className="text-slate-500 dark:text-slate-400">Запчастей пока нет.</p>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:hidden">
            {items.map((item) => (
              <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-semibold text-slate-900 dark:text-white">{item.name}</h2>
                <p className="mt-1 text-sm text-slate-500">{item.article} · {item.unit} · {money(item.price)}</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Свободно {item.freeQty} · резерв {item.reservedQty} · минимум {item.minStock}
                  {item.low ? ' · ниже минимума' : ''}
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
                  <th className="px-4 py-3 font-medium">Артикул</th>
                  <th className="px-4 py-3 font-medium">Название</th>
                  <th className="px-4 py-3 font-medium">Свободно</th>
                  <th className="px-4 py-3 font-medium">Резерв</th>
                  <th className="px-4 py-3 font-medium">Минимум</th>
                  <th className="px-4 py-3 font-medium">Цена</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.article}</td>
                    <td className="px-4 py-3 text-slate-900 dark:text-white">{item.name}</td>
                    <td className={`px-4 py-3 ${item.low ? 'font-medium text-red-600' : 'text-slate-600 dark:text-slate-400'}`}>
                      {item.freeQty} {item.unit}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.reservedQty}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.minStock}</td>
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
    </AppLayout>
  );
}

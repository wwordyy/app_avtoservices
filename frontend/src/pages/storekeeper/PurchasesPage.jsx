import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import SelectField from '../../components/SelectField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { getParts, refreshStorekeeperAlerts } from '../../api/parts.js';
import { createSupplier, getSuppliers } from '../../api/suppliers.js';
import { cancelPurchase, createPurchase, getPurchases, receivePurchase } from '../../api/purchases.js';
import { toFieldErrors } from '../../api/client.js';

function formatWhen(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
}

export default function PurchasesPage({ user, onLogout }) {
  const [params] = useSearchParams();
  const { confirm, dialog } = useConfirm();
  const [orders, setOrders] = useState([]);
  const [parts, setParts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState({
    supplierId: '',
    supplierName: '',
    partId: params.get('partId') ?? '',
    quantity: params.get('quantity') ?? '1',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [noticeTone, setNoticeTone] = useState('error');
  const [errors, setErrors] = useState({});

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function load() {
    const [nextOrders, nextParts, nextSuppliers] = await Promise.all([getPurchases(), getParts(), getSuppliers()]);
    setOrders(nextOrders);
    setParts(nextParts);
    setSuppliers(nextSuppliers);
    setForm((prev) => ({
      ...prev,
      supplierId: prev.supplierId || (nextSuppliers[0] ? String(nextSuppliers[0].id) : ''),
      partId: prev.partId || (nextParts[0] ? String(nextParts[0].id) : ''),
    }));
  }

  useEffect(() => {
    let cancelled = false;
    load()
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

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    try {
      let supplierId = Number(form.supplierId);
      if (!supplierId && form.supplierName.trim()) {
        const supplier = await createSupplier({ name: form.supplierName.trim() });
        supplierId = supplier.id;
        setSuppliers((list) => [...list, supplier]);
      }
      await createPurchase({
        supplierId,
        partId: Number(form.partId),
        quantity: Number(form.quantity),
      });
      setNoticeTone('success');
      setMessage('Заказ поставщику создан.');
      setForm((prev) => ({ ...prev, supplierName: '', quantity: '1' }));
      await load();
    } catch (err) {
      setNoticeTone('error');
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setSaving(false);
    }
  }

  async function receive(item) {
    if (!(await confirm(`Принять приход «${item.part.name}», ${item.quantity} ${item.part.unit}?`, { confirmLabel: 'Принять' }))) {
      return;
    }
    setMessage('');
    try {
      await receivePurchase(item.id);
      setNoticeTone('success');
      setMessage('Приход принят, остаток обновлён.');
      await load();
      refreshStorekeeperAlerts();
    } catch (err) {
      setNoticeTone('error');
      setMessage(err.message);
    }
  }

  async function cancel(item) {
    if (!(await confirm(`Отменить заказ «${item.part.name}»?`, { confirmLabel: 'Отменить' }))) return;
    setMessage('');
    try {
      await cancelPurchase(item.id);
      await load();
    } catch (err) {
      setNoticeTone('error');
      setMessage(err.message);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      {dialog}
      <PageHeader title="Заказы поставщикам" backTo="/storekeeper" backLabel="Главная" />
      <Alert tone={noticeTone}>{message}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : (
        <>
          <form
            onSubmit={submit}
            className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
            noValidate
          >
            <SelectField
              id="supplierId"
              name="supplierId"
              label="Поставщик"
              value={form.supplierId}
              onChange={change}
              error={errors.supplierId}
            >
              <option value="">Новый поставщик</option>
              {suppliers.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            {!form.supplierId && (
              <TextField
                id="supplierName"
                name="supplierName"
                label="Новый поставщик"
                value={form.supplierName}
                onChange={change}
                error={errors.name}
              />
            )}
            <SelectField id="partId" name="partId" label="Запчасть" value={form.partId} onChange={change} error={errors.partId}>
              <option value="">Выберите</option>
              {parts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.article}
                </option>
              ))}
            </SelectField>
            <TextField
              id="quantity"
              name="quantity"
              type="number"
              min="1"
              label="Количество"
              value={form.quantity}
              onChange={change}
              error={errors.quantity}
            />
            <div className="flex items-end">
              <Button type="submit" loading={saving} disabled={!form.partId || (!form.supplierId && !form.supplierName.trim())} className="w-full sm:w-auto">
                Заказать
              </Button>
            </div>
          </form>

          {orders.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400">Заказов поставщикам пока нет.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {orders.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {item.part.name} · {item.quantity} {item.part.unit}
                    </p>
                    <p className="text-sm text-slate-500">
                      {item.supplier.name} · {item.status} · {formatWhen(item.orderedAt)}
                    </p>
                  </div>
                  {item.status === 'заказан' && (
                    <div className="flex gap-2">
                      <Button type="button" onClick={() => receive(item)} className="flex-1 sm:flex-none">
                        Принять
                      </Button>
                      <Button type="button" variant="secondary" onClick={() => cancel(item)} className="flex-1 sm:flex-none">
                        Отменить
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </AppLayout>
  );
}

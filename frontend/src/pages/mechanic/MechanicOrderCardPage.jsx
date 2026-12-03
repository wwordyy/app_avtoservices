import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import Button from '../../components/Button.jsx';
import SelectField from '../../components/SelectField.jsx';
import TextField from '../../components/TextField.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { getServices } from '../../api/services.js';
import { getParts } from '../../api/parts.js';
import {
  addWorkOrderItem,
  getWorkOrder,
  markWorkOrderReady,
  refreshMechanicAlerts,
  removeWorkOrderItem,
  sendWorkOrderApproval,
} from '../../api/workOrders.js';

function formatWhen(value) {
  return new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
}

function money(value) {
  return Number(value).toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' });
}

function itemName(item) {
  return item.service?.name || item.part?.name || 'Позиция';
}

function isSingleQtyService(name) {
  return /диагностик/i.test(name ?? '');
}

export default function MechanicOrderCardPage({ user, onLogout }) {
  const { id } = useParams();
  const { confirm, dialog } = useConfirm();
  const [order, setOrder] = useState(null);
  const [services, setServices] = useState([]);
  const [parts, setParts] = useState([]);
  const [addKind, setAddKind] = useState('');
  const [itemForm, setItemForm] = useState({ serviceId: '', quantity: '1' });
  const [partForm, setPartForm] = useState({ partId: '', quantity: '1' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const changeItem = (e) => setItemForm({ ...itemForm, [e.target.name]: e.target.value });
  const changePart = (e) => {
    const next = { ...partForm, [e.target.name]: e.target.value };
    const selected = parts.find((part) => String(part.id) === (e.target.name === 'partId' ? next.partId : partForm.partId));
    const freeQty = selected?.freeQty ?? 0;
    if (freeQty > 0 && Number(next.quantity) > freeQty) {
      next.quantity = String(freeQty);
    }
    setPartForm(next);
  };

  function changeKind(e) {
    setAddKind(e.target.value);
    setItemForm({ serviceId: '', quantity: '1' });
    setPartForm({ partId: '', quantity: '1' });
  }

  function reloadParts() {
    getParts()
      .then(setParts)
      .catch(() => {});
  }

  useEffect(() => {
    let cancelled = false;
    getWorkOrder(id)
      .then((data) => {
        if (!cancelled) setOrder(data);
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
  }, [id]);

  useEffect(() => {
    if (order?.status !== 'в работе') return;
    let cancelled = false;
    getServices()
      .then((data) => {
        if (!cancelled) setServices(data);
      })
      .catch((err) => {
        if (!cancelled) setMessage(err.message);
      });
    getParts()
      .then((data) => {
        if (!cancelled) setParts(data);
      })
      .catch((err) => {
        if (!cancelled) setMessage(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [order?.status]);

  async function addPosition(e) {
    e.preventDefault();
    if (addKind !== 'service' && addKind !== 'part') return;
    setSaving(true);
    setMessage('');
    try {
      if (addKind === 'part') {
        setOrder(
          await addWorkOrderItem(id, {
            partId: Number(partForm.partId),
            quantity: Number(partForm.quantity),
          }),
        );
        setPartForm({ partId: '', quantity: '1' });
        reloadParts();
      } else {
        setOrder(
          await addWorkOrderItem(id, {
            serviceId: Number(itemForm.serviceId),
            quantity: Number(itemForm.quantity),
          }),
        );
        setItemForm({ serviceId: '', quantity: '1' });
      }
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeItem(itemId) {
    setSaving(true);
    setMessage('');
    try {
      setOrder(await removeWorkOrderItem(id, itemId));
      reloadParts();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function sendExtras() {
    const ok = await confirm('Отправить дополнительные работы клиенту?', { confirmLabel: 'Отправить' });
    if (!ok) return;
    setSaving(true);
    setMessage('');
    try {
      setOrder(await sendWorkOrderApproval(id));
      refreshMechanicAlerts();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function markReady() {
    const ok = await confirm('Отметить наряд готовым?', { confirmLabel: 'Готов' });
    if (!ok) return;
    setSaving(true);
    setMessage('');
    try {
      setOrder(await markWorkOrderReady(id));
      refreshMechanicAlerts();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  const items = order?.items ?? [];
  const inProgress = order?.status === 'в работе';
  const selectedService = services.find((service) => String(service.id) === itemForm.serviceId);
  const selectedPart = parts.find((part) => String(part.id) === partForm.partId);
  const partFreeQty = selectedPart?.freeQty ?? 0;
  const showQuantity = addKind === 'part' || !isSingleQtyService(selectedService?.name);
  const canSubmit =
    addKind === 'part' ? Boolean(partForm.partId) : addKind === 'service' ? Boolean(itemForm.serviceId) : false;

  return (
    <AppLayout user={user} onLogout={onLogout}>
      {dialog}
      <PageHeader title={order ? `Наряд №${order.id}` : 'Заказ-наряд'} backTo="/mechanic/orders" backLabel="Мои заказ-наряды" />
      <Alert>{message}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : !order ? (
        <p className="text-slate-500">Наряд не найден.</p>
      ) : (
        <div className="grid gap-6">
          {order.status === 'согласование' && (
            <Alert tone="warning">Смета у клиента. Дождитесь решения.</Alert>
          )}
          {inProgress && order.extraPending && (
            <Alert tone="warning">Есть дополнительные работы. Отправьте их клиенту, затем можно отметить готовность.</Alert>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,28rem)]">
          <dl className="grid gap-4 text-sm">
            <div>
              <dt className="text-slate-500">Статус</dt>
              <dd className="font-medium text-slate-900 dark:text-white">{order.status}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Визит</dt>
              <dd className="font-medium text-slate-900 dark:text-white">{formatWhen(order.scheduledAt)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Клиент</dt>
              <dd className="font-medium text-slate-900 dark:text-white">
                {order.car.client.fullName} · {order.car.client.phone}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Автомобиль</dt>
              <dd className="font-medium text-slate-900 dark:text-white">
                {order.car.makeModel} · {order.car.plateNumber}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Жалобы</dt>
              <dd className="whitespace-pre-wrap font-medium text-slate-900 dark:text-white">{order.complaint}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Пост</dt>
              <dd className="font-medium text-slate-900 dark:text-white">{order.bay?.name ?? '—'}</dd>
            </div>
          </dl>

          <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Работы</h2>
            {inProgress && (
              <form onSubmit={addPosition} className="mt-4 flex min-w-0 flex-col gap-3">
                <SelectField id="addKind" name="addKind" label="Добавить" value={addKind} onChange={changeKind}>
                  <option value="">Нет</option>
                  {services.length > 0 && <option value="service">Доп. работа</option>}
                  {parts.length > 0 && <option value="part">Запчасть</option>}
                </SelectField>
                {addKind === 'service' && (
                  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                    <div className="min-w-0 sm:min-w-[10rem] sm:flex-1">
                      <SelectField id="serviceId" name="serviceId" label="Работа" value={itemForm.serviceId} onChange={changeItem}>
                        <option value="">Выберите</option>
                        {services.map((service) => (
                          <option key={service.id} value={service.id}>
                            {service.name} · {money(service.price)}
                          </option>
                        ))}
                      </SelectField>
                    </div>
                    {showQuantity && (
                      <div className="sm:w-24">
                        <TextField
                          id="quantity"
                          name="quantity"
                          type="number"
                          min="1"
                          max="99"
                          label="Кол-во"
                          value={itemForm.quantity}
                          onChange={changeItem}
                        />
                      </div>
                    )}
                    <Button type="submit" loading={saving} disabled={!canSubmit} className="w-full shrink-0 sm:w-auto">
                      Добавить
                    </Button>
                  </div>
                )}
                {addKind === 'part' && (
                  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                    <div className="min-w-0 sm:min-w-[10rem] sm:flex-1">
                      <SelectField id="partId" name="partId" label="Запчасть" value={partForm.partId} onChange={changePart}>
                        <option value="">Выберите</option>
                        {parts.map((part) => (
                          <option key={part.id} value={part.id}>
                            {part.name} · {money(part.price)} · свободно {part.freeQty}
                          </option>
                        ))}
                      </SelectField>
                    </div>
                    <div className="sm:w-24">
                      <TextField
                        id="partQuantity"
                        name="quantity"
                        type="number"
                        min="1"
                        max={partFreeQty > 0 ? partFreeQty : 99}
                        label="Кол-во"
                        value={partForm.quantity}
                        onChange={changePart}
                      />
                    </div>
                    <Button type="submit" loading={saving} disabled={!canSubmit} className="w-full shrink-0 sm:w-auto">
                      Добавить
                    </Button>
                  </div>
                )}
              </form>
            )}

            {items.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Позиций пока нет.</p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{itemName(item)}</p>
                      <p className="text-slate-500">
                        {item.partId && !item.isReserved ? 'под заказ · ' : ''}
                        {isSingleQtyService(itemName(item)) ? money(item.price) : `${item.quantity} × ${money(item.price)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-slate-900 dark:text-white">{money(item.quantity * item.price)}</span>
                      {inProgress && item.isExtra && (
                        <button
                          type="button"
                          className="text-sm font-medium text-slate-500 underline underline-offset-2 hover:text-slate-800"
                          onClick={() => removeItem(item.id)}
                          disabled={saving}
                        >
                          Убрать
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">Итого: {money(order.totalAmount)}</p>

            {inProgress && (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                {order.extraPending ? (
                  <Button type="button" onClick={sendExtras} loading={saving} className="w-full sm:w-auto">
                    Отправить клиенту
                  </Button>
                ) : (
                  <Button type="button" onClick={markReady} loading={saving} className="w-full sm:w-auto">
                    Готов
                  </Button>
                )}
              </div>
            )}
          </section>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

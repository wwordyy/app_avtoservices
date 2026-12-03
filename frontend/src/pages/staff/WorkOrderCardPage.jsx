import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import Button from '../../components/Button.jsx';
import SelectField from '../../components/SelectField.jsx';
import TextField from '../../components/TextField.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { getServices } from '../../api/services.js';
import {
  acceptWorkOrder,
  addWorkOrderItem,
  cancelWorkOrder,
  getAcceptOptions,
  rescheduleWorkOrder,
  getWorkOrder,
  payWorkOrder,
  closeWorkOrder,
  refreshAdminAlerts,
  refreshMasterAlerts,
  removeWorkOrderItem,
  sendWorkOrderApproval,
} from '../../api/workOrders.js';

function formatWhen(value) {
  return new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
}

function isOverdue(order) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return order.status === 'записан' && new Date(order.scheduledAt) < start;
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

function toDateTimeLocal(value) {
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function tomorrowSameTime(value) {
  const date = new Date(value);
  date.setDate(date.getDate() + 1);
  return toDateTimeLocal(date);
}

export default function WorkOrderCardPage({ user, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { confirm, dialog } = useConfirm();
  const isMaster = user.role === 'мастер-приёмщик';
  const isAdmin = user.role === 'администратор';
  const base = isMaster ? '/master' : '/admin';
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [options, setOptions] = useState(null);
  const [form, setForm] = useState({ mechanicId: '', bayId: '' });
  const [rescheduleAt, setRescheduleAt] = useState('');
  const [services, setServices] = useState([]);
  const [itemForm, setItemForm] = useState({ serviceId: '', quantity: '1' });
  const [payMethod, setPayMethod] = useState('наличные');

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const changeItem = (e) => setItemForm({ ...itemForm, [e.target.name]: e.target.value });

  useEffect(() => {
    let cancelled = false;
    setOptions(null);
    setForm({ mechanicId: '', bayId: '' });
    setLoading(true);
    getWorkOrder(id)
      .then(async (data) => {
        if (cancelled) return;
        setOrder(data);
        if (!(isMaster && data.status === 'записан')) return;
        setRescheduleAt(tomorrowSameTime(data.scheduledAt));
        const opts = await getAcceptOptions();
        if (cancelled) return;
        setOptions(opts);
        setForm({
          mechanicId: opts.suggestedMechanicId ? String(opts.suggestedMechanicId) : '',
          bayId: opts.suggestedBayId ? String(opts.suggestedBayId) : '',
        });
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
  }, [id, isMaster]);

  useEffect(() => {
    if (!isMaster || order?.status !== 'принят') return;
    let cancelled = false;
    getServices()
      .then((data) => {
        if (!cancelled) setServices(data);
      })
      .catch((err) => {
        if (!cancelled) setMessage(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [isMaster, order?.status]);

  async function submitAccept(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const data = await acceptWorkOrder(id, {
        mechanicId: Number(form.mechanicId),
        bayId: Number(form.bayId),
      });
      setOrder(data);
      setOptions(null);
      refreshMasterAlerts();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function submitReschedule(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const data = await rescheduleWorkOrder(id, {
        scheduledAt: rescheduleAt ? new Date(rescheduleAt).toISOString() : '',
      });
      refreshMasterAlerts();
      navigate(`${base}/orders`, {
        replace: true,
        state: { message: `Визит перенесён на ${formatWhen(data.scheduledAt)}` },
      });
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function cancelVisit() {
    if (!(await confirm('Отменить эту запись?', { confirmLabel: 'Отменить' }))) return;
    setSaving(true);
    setMessage('');
    try {
      const data = await cancelWorkOrder(id);
      setOrder(data);
      setOptions(null);
      refreshMasterAlerts();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function addItem(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const selected = services.find((service) => String(service.id) === itemForm.serviceId);
      const data = await addWorkOrderItem(id, {
        serviceId: Number(itemForm.serviceId),
        quantity: isSingleQtyService(selected?.name) ? 1 : Number(itemForm.quantity),
      });
      setOrder(data);
      setItemForm({ serviceId: '', quantity: '1' });
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeItem(itemId) {
    if (!(await confirm('Убрать услугу из сметы?', { confirmLabel: 'Убрать' }))) return;
    setSaving(true);
    setMessage('');
    try {
      setOrder(await removeWorkOrderItem(id, itemId));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function sendEstimate() {
    if (!(await confirm('Отправить смету клиенту?', { confirmLabel: 'Отправить' }))) return;
    setSaving(true);
    setMessage('');
    try {
      setOrder(await sendWorkOrderApproval(id));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function submitPay(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      setOrder(await payWorkOrder(id, { method: payMethod }));
      refreshAdminAlerts();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function closeOrder() {
    if (!(await confirm('Закрыть наряд?', { confirmLabel: 'Закрыть' }))) return;
    setSaving(true);
    setMessage('');
    try {
      setOrder(await closeWorkOrder(id));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  const booked = order?.status === 'записан';
  const canEditEstimate = isMaster && order?.status === 'принят';
  const canPay = isAdmin && order?.status === 'готов' && !order?.payment;
  const items = order?.items ?? [];
  const selectedService = services.find((service) => String(service.id) === itemForm.serviceId);
  const showQuantity = Boolean(selectedService) && !isSingleQtyService(selectedService.name);
  const noFreeBay = Boolean(options) && options.bays.length === 0;
  const suggestedMechanic = options?.mechanics?.find((item) => item.id === options.suggestedMechanicId);
  const suggestedBay = options?.bays?.find((item) => item.id === options.suggestedBayId);

  return (
    <AppLayout user={user} onLogout={onLogout}>
      {dialog}
      <PageHeader title={order ? `Наряд №${order.id}` : 'Заказ-наряд'} backTo={`${base}/orders`} backLabel="Заказ-наряды" />
      <Alert>{message}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : !order ? (
        <p className="text-slate-500">Наряд не найден.</p>
      ) : (
        <div className="grid gap-6">
          {isMaster && booked && isOverdue(order) && (
            <Alert tone="warning">Клиент не явился. Примите автомобиль или отмените запись.</Alert>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]">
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
                <dd>
                  <Link to={`${base}/clients/${order.car.client.id}`} className="font-medium text-brand-600 hover:text-brand-700">
                    {order.car.client.fullName}
                  </Link>
                  <span className="text-slate-400"> · {order.car.client.phone}</span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Автомобиль</dt>
                <dd>
                  <Link to={`${base}/cars/${order.car.id}`} className="font-medium text-brand-600 hover:text-brand-700">
                    {order.car.makeModel} · {order.car.plateNumber}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Жалобы</dt>
                <dd className="whitespace-pre-wrap font-medium text-slate-900 dark:text-white">{order.complaint}</dd>
              </div>
              {!(isMaster && booked) && (
                <div>
                  <dt className="text-slate-500">Механик / пост</dt>
                  <dd className="font-medium text-slate-900 dark:text-white">
                    {order.mechanic || order.bay
                      ? `${order.mechanic?.user?.fullName ?? '—'} · ${order.bay?.name ?? '—'}`
                      : 'Назначаются при приёме автомобиля'}
                  </dd>
                </div>
              )}
            </dl>

            {isMaster && booked && noFreeBay && (
              <form
                onSubmit={submitReschedule}
                className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Свободных постов нет. Предложено то же время на завтра. Можно поправить и перенести визит.
                </p>
                <TextField
                  id="rescheduleAt"
                  name="rescheduleAt"
                  type="datetime-local"
                  label="Новая дата и время"
                  value={rescheduleAt}
                  onChange={(e) => setRescheduleAt(e.target.value)}
                />
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button type="submit" loading={saving} disabled={!rescheduleAt} className="w-full sm:w-auto">
                    Перенести визит
                  </Button>
                  <Button type="button" variant="secondary" onClick={cancelVisit} disabled={saving} className="w-full sm:w-auto">
                    Отменить запись
                  </Button>
                </div>
              </form>
            )}

            {isMaster && booked && options && !noFreeBay && (
              <form
                onSubmit={submitAccept}
                className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Система предложила свободный пост и механика с меньшей загрузкой. Можно оставить или выбрать других.
                </p>
                <SelectField
                  id="mechanicId"
                  name="mechanicId"
                  label="Механик"
                  value={form.mechanicId}
                  onChange={change}
                  hint={
                    suggestedMechanic
                      ? `Предложен: ${suggestedMechanic.fullName} · открытых нарядов ${suggestedMechanic.openOrders}`
                      : 'Нет механиков'
                  }
                >
                  <option value="">Выберите</option>
                  {(options?.mechanics ?? []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.fullName}
                      {item.specialization ? ` · ${item.specialization}` : ''} · {item.openOrders} откр.
                    </option>
                  ))}
                </SelectField>
                <SelectField
                  id="bayId"
                  name="bayId"
                  label="Пост"
                  value={form.bayId}
                  onChange={change}
                  hint={suggestedBay ? `Предложен свободный: ${suggestedBay.name}` : 'Нет свободных постов'}
                >
                  <option value="">Выберите</option>
                  {(options?.bays ?? []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </SelectField>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button type="submit" loading={saving} disabled={!form.mechanicId || !form.bayId} className="w-full sm:w-auto">
                    Подтвердить приём
                  </Button>
                  <Button type="button" variant="secondary" onClick={cancelVisit} disabled={saving} className="w-full sm:w-auto">
                    Отменить запись
                  </Button>
                </div>
              </form>
            )}
          </div>

          {!booked && order.status !== 'отменён' && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Смета</h2>
              {order.status === 'согласование' && (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Отправлена клиенту на согласование.</p>
              )}
              {order.approvalStatus === 'отклонена' && order.status === 'принят' && (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Клиент отклонил смету. Исправьте и отправьте снова.</p>
              )}
              {order.status === 'в работе' && (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Клиент принял смету.</p>
              )}

              {canEditEstimate && (
                <form onSubmit={addItem} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="sm:flex-1">
                    <SelectField id="serviceId" name="serviceId" label="Услуга" value={itemForm.serviceId} onChange={changeItem}>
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
                  <Button type="submit" loading={saving} disabled={!itemForm.serviceId} className="w-full sm:w-auto">
                    Добавить
                  </Button>
                </form>
              )}

              {items.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                  {canEditEstimate ? 'Добавьте услуги из справочника.' : 'Позиций пока нет.'}
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{itemName(item)}</p>
                        <p className="text-slate-500">
                          {item.partId && !item.isReserved ? 'под заказ · ' : ''}
                          {isSingleQtyService(itemName(item))
                            ? money(item.price)
                            : `${item.quantity} × ${money(item.price)}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-slate-900 dark:text-white">{money(item.quantity * item.price)}</span>
                        {canEditEstimate && (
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

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Итого: {money(order.totalAmount)}</p>
                {canEditEstimate && (
                  <Button
                    type="button"
                    onClick={sendEstimate}
                    loading={saving}
                    disabled={items.length === 0}
                    className="w-full sm:w-auto"
                  >
                    Отправить клиенту
                  </Button>
                )}
              </div>
            </section>
          )}

          {(canPay || order.payment) && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Оплата</h2>
              {order.payment ? (
                <div className="mt-2 grid gap-3">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {money(order.payment.amount)} · {order.payment.method} ·{' '}
                    {formatWhen(order.payment.paidAt)}
                  </p>
                  <a
                    href={`/api/work-orders/${order.id}/receipt`}
                    className="text-sm font-medium text-brand-600 underline underline-offset-2 hover:text-brand-700"
                  >
                    Скачать чек
                  </a>
                  {order.status === 'закрыт' && order.actFile && (
                    <a
                      href={`/api/work-orders/${order.id}/act`}
                      className="text-sm font-medium text-brand-600 underline underline-offset-2 hover:text-brand-700"
                    >
                      Скачать акт
                    </a>
                  )}
                  {isAdmin && order.status === 'готов' && (
                    <Button type="button" onClick={closeOrder} loading={saving} className="w-full sm:w-auto">
                      Закрыть наряд
                    </Button>
                  )}
                </div>
              ) : (
                <form onSubmit={submitPay} className="mt-4 flex flex-col gap-3">
                  <div className="sm:w-56">
                    <SelectField
                      id="payMethod"
                      name="payMethod"
                      label="Способ"
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value)}
                    >
                      <option value="наличные">наличные</option>
                      <option value="карта">карта</option>
                    </SelectField>
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      К оплате: {money(order.totalAmount)}
                    </p>
                    <Button type="submit" loading={saving} className="w-full sm:w-auto">
                      Принять оплату
                    </Button>
                  </div>
                </form>
              )}
            </section>
          )}
        </div>
      )}
    </AppLayout>
  );
}

import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import Button from '../../components/Button.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { decideWorkOrder, getWorkOrder, refreshClientAlerts } from '../../api/workOrders.js';

function formatWhen(value) {
  return new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
}

function money(value) {
  return Number(value).toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' });
}

function itemName(item) {
  return item.service?.name || item.part?.name || 'Позиция';
}

export default function ClientOrderCardPage({ user, onLogout }) {
  const { id } = useParams();
  const { confirm, dialog } = useConfirm();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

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

  async function decide(approved) {
    const ok = await confirm(approved ? 'Принять смету?' : 'Отклонить смету?', {
      confirmLabel: approved ? 'Принять' : 'Отклонить',
    });
    if (!ok) return;
    setSaving(true);
    setMessage('');
    try {
      setOrder(await decideWorkOrder(id, approved));
      refreshClientAlerts();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  const items = order?.items ?? [];
  const waiting = order?.status === 'согласование';

  return (
    <AppLayout user={user} onLogout={onLogout}>
      {dialog}
      <PageHeader title={order ? `Наряд №${order.id}` : 'Заказ-наряд'} backTo="/client/orders" backLabel="Статус ремонта" />
      <Alert>{message}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : !order ? (
        <p className="text-slate-500">Наряд не найден.</p>
      ) : (
        <div className="grid max-w-xl gap-6">
          {waiting && (
            <Alert tone="warning">Мастер отправил смету. Примите или отклоните работы.</Alert>
          )}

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
              <dt className="text-slate-500">Автомобиль</dt>
              <dd className="font-medium text-slate-900 dark:text-white">
                {order.car.makeModel} · {order.car.plateNumber}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Жалобы</dt>
              <dd className="whitespace-pre-wrap font-medium text-slate-900 dark:text-white">{order.complaint}</dd>
            </div>
          </dl>

          {items.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Смета</h2>
              {order.status === 'в работе' && (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Вы приняли смету.</p>
              )}
              {order.approvalStatus === 'отклонена' && (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Смета отклонена. Мастер отправит новую.</p>
              )}
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{itemName(item)}</p>
                      <p className="text-slate-500">
                        {item.partId && !item.isReserved ? 'под заказ · ' : ''}
                        {item.quantity} × {money(item.price)}
                      </p>
                    </div>
                    <span className="font-medium text-slate-900 dark:text-white">{money(item.quantity * item.price)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">Итого: {money(order.totalAmount)}</p>
              {(order.payment || (order.status === 'закрыт' && order.actFile)) && (
                <div className="mt-3 flex flex-col gap-2">
                  {order.payment && (
                    <a
                      href={`/api/work-orders/${order.id}/receipt`}
                      className="text-sm font-medium text-brand-600 underline underline-offset-2 hover:text-brand-700"
                    >
                      Скачать чек
                    </a>
                  )}
                  {order.status === 'закрыт' && order.actFile && (
                    <a
                      href={`/api/work-orders/${order.id}/act`}
                      className="text-sm font-medium text-brand-600 underline underline-offset-2 hover:text-brand-700"
                    >
                      Скачать акт
                    </a>
                  )}
                </div>
              )}
              {waiting && (
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <Button type="button" onClick={() => decide(true)} loading={saving} className="w-full sm:w-auto">
                    Принять смету
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => decide(false)}
                    disabled={saving}
                    className="w-full sm:w-auto"
                  >
                    Отклонить
                  </Button>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </AppLayout>
  );
}

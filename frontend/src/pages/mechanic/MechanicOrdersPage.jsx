import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { getWorkOrders } from '../../api/workOrders.js';

function formatWhen(value) {
  return new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
}

export default function MechanicOrdersPage({ user, onLogout }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    getWorkOrders({ open: true })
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

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Мои заказ-наряды" backTo="/mechanic" backLabel="Главная" />
      <Alert>{message}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : items.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">Нет назначенных заказ-нарядов.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => (
            <Link
              key={item.id}
              to={`/mechanic/orders/${item.id}`}
              className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold text-slate-900 dark:text-white">Наряд №{item.id}</h2>
                <span className="text-xs text-slate-500">{item.status}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {item.car.makeModel} · {item.car.plateNumber}
              </p>
              <p className="mt-1 text-sm text-slate-500">{item.car.client.fullName}</p>
              <p className="mt-1 text-sm text-slate-500">{formatWhen(item.scheduledAt)}</p>
            </Link>
          ))}
        </div>
      )}
    </AppLayout>
  );
}

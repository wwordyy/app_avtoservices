import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { getUnpaidWorkOrders } from '../../api/workOrders.js';

function money(value) {
  return Number(value).toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' });
}

export default function PaymentsPage({ user, onLogout }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    getUnpaidWorkOrders()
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
      <PageHeader title="Оплата" backTo="/admin" backLabel="Главная" />
      <Alert>{message}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : items.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">Нарядов к оплате нет.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => (
            <Link
              key={item.id}
              to={`/admin/orders/${item.id}`}
              className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold text-slate-900 dark:text-white">Наряд №{item.id}</h2>
                <span className="text-sm font-medium text-slate-900 dark:text-white">{money(item.totalAmount)}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {item.car.makeModel} · {item.car.plateNumber}
              </p>
              <p className="mt-1 text-sm text-slate-500">{item.car.client.fullName}</p>
            </Link>
          ))}
        </div>
      )}
    </AppLayout>
  );
}

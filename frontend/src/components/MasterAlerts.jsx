import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Alert from './Alert.jsx';
import { getOverdueWorkOrders, MASTER_ALERTS_REFRESH } from '../api/workOrders.js';

function formatWhen(value) {
  return new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
}

export default function MasterAlerts() {
  const { pathname } = useLocation();
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    function load() {
      getOverdueWorkOrders()
        .then((data) => {
          if (!cancelled) setItems(data);
        })
        .catch(() => {
          if (!cancelled) setItems([]);
        });
    }
    load();
    window.addEventListener(MASTER_ALERTS_REFRESH, load);
    return () => {
      cancelled = true;
      window.removeEventListener(MASTER_ALERTS_REFRESH, load);
    };
  }, [pathname]);

  if (!items.length) return null;

  return (
    <div className="mb-6">
      <Alert tone="warning">
        <p className="font-medium">Клиент не явился</p>
        <p className="mt-1">Время записи прошло. Примите автомобиль или отмените запись.</p>
        <ul className="mt-2 flex flex-col gap-1">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                to={`/master/orders/${item.id}`}
                className="font-medium underline underline-offset-2"
              >
                Наряд №{item.id}
              </Link>
              <span>
                {' '}
                · {item.car.client.fullName} · {item.car.plateNumber} · {formatWhen(item.scheduledAt)}
              </span>
            </li>
          ))}
        </ul>
      </Alert>
    </div>
  );
}

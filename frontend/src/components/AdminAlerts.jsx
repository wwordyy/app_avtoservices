import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Alert from './Alert.jsx';
import { ADMIN_ALERTS_REFRESH, getUnpaidWorkOrders } from '../api/workOrders.js';

export default function AdminAlerts() {
  const { pathname } = useLocation();
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    function load() {
      getUnpaidWorkOrders()
        .then((data) => {
          if (!cancelled) setItems(data);
        })
        .catch(() => {
          if (!cancelled) setItems([]);
        });
    }
    load();
    window.addEventListener(ADMIN_ALERTS_REFRESH, load);
    return () => {
      cancelled = true;
      window.removeEventListener(ADMIN_ALERTS_REFRESH, load);
    };
  }, [pathname]);

  if (!items.length) return null;

  return (
    <div className="mb-6">
      <Alert tone="warning">
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <li key={item.id}>
              <Link to={`/admin/orders/${item.id}`} className="font-medium underline underline-offset-2">
                К оплате: наряд №{item.id}, {item.car.makeModel}
              </Link>
            </li>
          ))}
        </ul>
      </Alert>
    </div>
  );
}

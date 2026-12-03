import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Alert from './Alert.jsx';
import { getToStartWorkOrders, MECHANIC_ALERTS_REFRESH } from '../api/workOrders.js';

export default function MechanicAlerts() {
  const { pathname } = useLocation();
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    function load() {
      getToStartWorkOrders()
        .then((data) => {
          if (!cancelled) setItems(data);
        })
        .catch(() => {
          if (!cancelled) setItems([]);
        });
    }
    load();
    window.addEventListener(MECHANIC_ALERTS_REFRESH, load);
    return () => {
      cancelled = true;
      window.removeEventListener(MECHANIC_ALERTS_REFRESH, load);
    };
  }, [pathname]);

  if (!items.length) return null;

  return (
    <div className="mb-6">
      <Alert tone="warning">
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <li key={item.id}>
              <Link to={`/mechanic/orders/${item.id}`} className="font-medium underline underline-offset-2">
                Можно приступать, {item.car.makeModel}
              </Link>
            </li>
          ))}
        </ul>
      </Alert>
    </div>
  );
}

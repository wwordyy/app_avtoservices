import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Alert from './Alert.jsx';
import { getShortage, STOREKEEPER_ALERTS_REFRESH } from '../api/parts.js';

export default function StorekeeperAlerts() {
  const { pathname } = useLocation();
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    function load() {
      getShortage()
        .then((data) => {
          if (!cancelled) setItems(data.lowStock ?? []);
        })
        .catch(() => {
          if (!cancelled) setItems([]);
        });
    }
    load();
    window.addEventListener(STOREKEEPER_ALERTS_REFRESH, load);
    return () => {
      cancelled = true;
      window.removeEventListener(STOREKEEPER_ALERTS_REFRESH, load);
    };
  }, [pathname]);

  if (!items.length) return null;

  return (
    <div className="mb-6">
      <Alert tone="warning">
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <li key={item.id}>
              <Link to="/storekeeper/shortage" className="font-medium underline underline-offset-2">
                На складе ниже минимума: {item.name}
              </Link>
            </li>
          ))}
        </ul>
      </Alert>
    </div>
  );
}

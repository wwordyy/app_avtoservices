import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Alert from './Alert.jsx';
import { CLIENT_ALERTS_REFRESH, getClientNotices } from '../api/workOrders.js';

function formatTime(value) {
  return new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function visitLabel(scheduledAt) {
  const visit = new Date(scheduledAt);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = new Date(visit);
  day.setHours(0, 0, 0, 0);
  const diff = Math.round((day - today) / 86400000);
  if (diff === 0) return 'Сегодня';
  if (diff === 1) return 'Завтра';
  return visit.toLocaleDateString('ru-RU', { dateStyle: 'short' });
}

export default function ClientAlerts() {
  const { pathname } = useLocation();
  const [notices, setNotices] = useState({ estimates: [], visits: [] });

  useEffect(() => {
    let cancelled = false;
    function load() {
      getClientNotices()
        .then((data) => {
          if (!cancelled) {
            setNotices({
              estimates: data.estimates ?? [],
              visits: data.visits ?? [],
            });
          }
        })
        .catch(() => {
          if (!cancelled) setNotices({ estimates: [], visits: [] });
        });
    }
    load();
    window.addEventListener(CLIENT_ALERTS_REFRESH, load);
    return () => {
      cancelled = true;
      window.removeEventListener(CLIENT_ALERTS_REFRESH, load);
    };
  }, [pathname]);

  const { estimates, visits } = notices;
  if (!estimates.length && !visits.length) return null;

  return (
    <div className="mb-6 flex flex-col gap-3">
      {estimates.length > 0 && (
        <Alert tone="warning">
          <p className="font-medium">Мастер отправил смету — примите или отклоните</p>
          <ul className="mt-2 flex flex-col gap-1">
            {estimates.map((item) => (
              <li key={item.id}>
                <Link to={`/client/orders/${item.id}`} className="font-medium underline underline-offset-2">
                  Наряд №{item.id}
                </Link>
                <span>
                  {' '}
                  · {item.car.makeModel} · {item.car.plateNumber}
                </span>
              </li>
            ))}
          </ul>
        </Alert>
      )}
      {visits.length > 0 && (
        <Alert tone="warning">
          <ul className="flex flex-col gap-1">
            {visits.map((item) => (
              <li key={item.id}>
                <Link to={`/client/orders/${item.id}`} className="font-medium underline underline-offset-2">
                  {visitLabel(item.scheduledAt)} визит, {item.car.makeModel}, {formatTime(item.scheduledAt)}
                </Link>
              </li>
            ))}
          </ul>
        </Alert>
      )}
    </div>
  );
}

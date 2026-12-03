import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Alert from '../../components/Alert.jsx';
import { ALERTS_REFRESH, dismissAutomationAlert, getAutomationAlerts } from '../../api/automation.js';

export default function AutomationAlerts() {
  const { pathname } = useLocation();
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    let cancelled = false;
    function load() {
      getAutomationAlerts()
        .then((items) => {
          if (!cancelled) setAlerts(items);
        })
        .catch(() => {
          if (!cancelled) setAlerts([]);
        });
    }
    load();
    const timer = setInterval(load, 15000);
    window.addEventListener(ALERTS_REFRESH, load);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener(ALERTS_REFRESH, load);
    };
  }, [pathname]);

  async function dismiss(id) {
    setAlerts((list) => list.filter((item) => item.id !== id));
    await dismissAutomationAlert(id).catch(() => {});
  }

  if (!alerts.length) return null;

  return (
    <div className="mb-6 flex flex-col gap-3">
      {alerts.map((alert) => (
        <Alert key={alert.id} tone={alert.tone}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="font-medium">{alert.title}</p>
              <p className="mt-1">{alert.text}</p>
              {alert.to && (
                <Link to={alert.to} className="mt-2 inline-block font-medium underline underline-offset-2">
                  {alert.toLabel || 'Открыть'}
                </Link>
              )}
            </div>
            <button
              type="button"
              className="shrink-0 self-start text-sm font-medium underline underline-offset-2"
              onClick={() => dismiss(alert.id)}
            >
              Скрыть
            </button>
          </div>
        </Alert>
      ))}
    </div>
  );
}

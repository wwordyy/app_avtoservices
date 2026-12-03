import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { getShortage } from '../../api/parts.js';

export default function ShortagePage({ user, onLogout }) {
  const navigate = useNavigate();
  const [data, setData] = useState({ lowStock: [], waiting: [] });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    getShortage()
      .then((value) => {
        if (!cancelled) setData({ lowStock: value.lowStock ?? [], waiting: value.waiting ?? [] });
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

  function orderPart(part, quantity) {
    const qty = Math.max(1, quantity ?? part.minStock - part.freeQty);
    navigate(`/storekeeper/purchases?partId=${part.id}&quantity=${qty}`);
  }

  const empty = data.lowStock.length === 0 && data.waiting.length === 0;

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Нехватка" backTo="/storekeeper" backLabel="Главная" />
      <Alert>{message}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : empty ? (
        <p className="text-slate-500 dark:text-slate-400">Нехватки нет.</p>
      ) : (
        <div className="grid gap-8">
          {data.lowStock.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">Ниже минимума</h2>
              <div className="flex flex-col gap-3">
                {data.lowStock.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{item.name}</p>
                      <p className="text-sm text-slate-500">
                        {item.article} · свободно {item.freeQty} {item.unit} · минимум {item.minStock}
                      </p>
                    </div>
                    <Button onClick={() => orderPart(item)} className="w-full sm:w-auto">
                      Заказать
                    </Button>
                  </article>
                ))}
              </div>
            </section>
          )}

          {data.waiting.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">Под заказ в нарядах</h2>
              <div className="flex flex-col gap-3">
                {data.waiting.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {item.part.name} · {item.quantity} {item.part.unit}
                      </p>
                      <p className="text-sm text-slate-500">
                        Наряд №{item.workOrderId} · {item.car.makeModel} · {item.car.plateNumber} · {item.status}
                      </p>
                    </div>
                    <Button onClick={() => orderPart(item.part, item.quantity)} className="w-full sm:w-auto">
                      Заказать
                    </Button>
                  </article>
                ))}
              </div>
            </section>
          )}

          <p className="text-sm text-slate-500">
            Приход оформляется в{' '}
            <Link to="/storekeeper/purchases" className="font-medium text-brand-600 hover:text-brand-700">
              заказах поставщикам
            </Link>
            .
          </p>
        </div>
      )}
    </AppLayout>
  );
}

import { useState } from 'react';
import DbAdminLayout from './DbAdminLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { runIntegrity } from '../../api/backups.js';

function formatTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('ru-RU');
}

export default function IntegrityPage({ user, onLogout }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function run() {
    setLoading(true);
    setMessage('');
    try {
      setResult(await runIntegrity());
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  const issues = Array.isArray(result?.issues) ? result.issues : [];
  const ok = issues.length === 0;

  return (
    <DbAdminLayout user={user} onLogout={onLogout}>
      <PageHeader title="Проверка целостности">
        <Button onClick={run} loading={loading} className="w-full sm:w-auto">
          Запустить проверку
        </Button>
      </PageHeader>

      <Alert>{message}</Alert>
      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
        Сверка резерва запчастей, закрытых нарядов без оплаты или акта, сумм оплаты, статусов постов, карточек
        механиков и позиций наряда.
      </p>

      {loading && !result ? (
        <Loader fullScreen={false} />
      ) : result ? (
        <>
          <Alert tone={ok ? 'success' : 'warning'}>
            {ok
              ? `Расхождений нет. Проверено ${formatTime(result.checkedAt)}`
              : `Найдено расхождений: ${issues.length}. Проверено ${formatTime(result.checkedAt)}`}
          </Alert>

          {issues.length > 0 && (
            <>
              <div className="mt-4 flex flex-col gap-3 lg:hidden">
                {issues.map((item) => (
                  <article
                    key={`${item.code}-${item.entity}-${item.entityId}`}
                    className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <p className="text-xs text-slate-500">
                      {item.entity} #{item.entityId}
                    </p>
                    <p className="mt-1 text-slate-900 dark:text-white">{item.message || item.detail}</p>
                  </article>
                ))}
              </div>
              <div className="mt-4 hidden overflow-x-auto rounded-xl border border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">Объект</th>
                      <th className="px-4 py-3 font-medium">Номер</th>
                      <th className="px-4 py-3 font-medium">Расхождение</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issues.map((item) => (
                      <tr
                        key={`${item.code}-${item.entity}-${item.entityId}`}
                        className="border-b border-slate-100 last:border-0 dark:border-slate-800"
                      >
                        <td className="px-4 py-3">{item.entity}</td>
                        <td className="px-4 py-3">{item.entityId}</td>
                        <td className="px-4 py-3 text-slate-900 dark:text-white">{item.message || item.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      ) : (
        <p className="text-slate-500">Нажмите «Запустить проверку», чтобы сверить данные.</p>
      )}
    </DbAdminLayout>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DbAdminLayout from './DbAdminLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { getMonitoring } from '../../api/monitoring.js';
import MonitoringCharts from './MonitoringCharts.jsx';

const KIND_LABEL = {
  full: 'полная',
  incremental: 'инкрементальная',
  restore: 'восстановление',
  restore_test: 'тест восстановления',
  archive: 'архивация',
};

const STATUS_LABEL = {
  success: 'успешно',
  error: 'ошибка',
  running: 'выполняется',
};

function formatBytes(value) {
  if (value == null || Number.isNaN(value)) return '—';
  const abs = Math.abs(value);
  if (abs < 1024) return `${Math.round(value)} Б`;
  if (abs < 1024 ** 2) return `${(value / 1024).toFixed(1)} КБ`;
  if (abs < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} МБ`;
  return `${(value / 1024 ** 3).toFixed(2)} ГБ`;
}

function formatRate(value) {
  if (value == null) return '—';
  return `${formatBytes(value)}/с`;
}

function formatAge(iso) {
  if (!iso) return '—';
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'только что';
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours} ч назад`;
  return `${Math.floor(hours / 24)} дн. назад`;
}

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('ru-RU');
}

function MetricCard({ title, value, hint, warn = false }) {
  return (
    <article
      className={`rounded-xl border bg-white p-5 dark:bg-slate-900 ${
        warn ? 'border-brand-500' : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</h3>
      <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">{value}</p>
      {hint && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{hint}</p>}
    </article>
  );
}

export default function MonitoringPage({ user, onLogout }) {
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');

  async function load(silent = false) {
    if (!silent) setRefreshing(true);
    setMessage('');
    try {
      const snapshot = await getMonitoring();
      setData(snapshot);
      setHistory((points) =>
        [
          ...points,
          {
            at: Date.now(),
            read: snapshot.io?.readBytesPerSec ?? 0,
            write: snapshot.io?.writeBytesPerSec ?? 0,
          },
        ].slice(-24),
      );
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(() => load(true), 5000);
    return () => clearInterval(timer);
  }, []);

  const backup = data?.backup?.last;
  const backupAgeFrom = backup?.finishedAt ?? backup?.startedAt;
  const diskUsed =
    data?.disk?.totalBytes != null && data?.disk?.freeBytes != null
      ? data.disk.totalBytes - data.disk.freeBytes
      : null;
  const warned = new Set((data?.advice ?? []).filter((item) => item.tone !== 'success').map((item) => item.metric));
  const advice = data?.advice ?? [];

  return (
    <DbAdminLayout user={user} onLogout={onLogout}>
      <PageHeader title="Мониторинг">
        <Button onClick={() => load()} loading={refreshing} className="w-full sm:w-auto">
          Обновить
        </Button>
      </PageHeader>

      <div className="mb-4 space-y-3">
        <Alert>{message}</Alert>
        {advice.map((item) => (
          <Alert key={item.id} tone={item.tone}>
            <p className="font-medium">{item.title}</p>
            <p className="mt-1">{item.text}</p>
            {item.to && (
              <Link to={item.to} className="mt-2 inline-block font-medium underline underline-offset-2">
                {item.toLabel || 'Открыть'}
              </Link>
            )}
          </Alert>
        ))}
      </div>

      {loading ? (
        <Loader fullScreen={false} />
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <MetricCard
              title="Размер базы"
              value={formatBytes(data.database.sizeBytes)}
              hint={data.database.name}
              warn={warned.has('size')}
            />
            <MetricCard
              title="Свободно на диске"
              value={formatBytes(data.disk.freeBytes)}
              hint={data.disk.totalBytes != null ? `занято ${formatBytes(diskUsed)} из ${formatBytes(data.disk.totalBytes)}` : data.disk.path}
              warn={warned.has('disk')}
            />
            <MetricCard
              title="Подключения"
              value={
                data.activity.maxConnections
                  ? `${data.activity.connections} / ${data.activity.maxConnections}`
                  : data.activity.connections
              }
              hint="сколько соединений сервер держит к базе"
              warn={warned.has('connections')}
            />
            <MetricCard
              title="Запросы"
              value={data.activity.activeQueries}
              hint="выполняются сейчас"
              warn={warned.has('queries')}
            />
            <MetricCard
              title="Чтение"
              value={formatRate(data.io.readBytesPerSec)}
              hint="скорость чтения с диска"
              warn={warned.has('read')}
            />
            <MetricCard
              title="Запись"
              value={formatRate(data.io.writeBytesPerSec)}
              hint="скорость записи на диск"
              warn={warned.has('write')}
            />
            <MetricCard
              title="Последняя копия"
              value={backup ? STATUS_LABEL[backup.status] ?? backup.status : 'нет'}
              hint={
                backup
                  ? `${KIND_LABEL[backup.kind] ?? backup.kind} · ${formatAge(backupAgeFrom)}`
                  : 'резервная копия ещё не создавалась'
              }
              warn={warned.has('backup')}
            />
          </div>
          {backup && (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              {backup.fileName ? `${backup.fileName} · ` : ''}
              {backup.sizeMb != null ? `${backup.sizeMb} МБ · ` : ''}
              {formatTime(backupAgeFrom)}
            </p>
          )}
          <MonitoringCharts
            disk={data.disk}
            activity={data.activity}
            history={history}
            tables={data.tables ?? []}
            system={data.system}
            formatBytes={formatBytes}
          />
          <p className="mt-2 text-xs text-slate-400">Обновлено {formatTime(data.collectedAt)}</p>
        </>
      ) : null}
    </DbAdminLayout>
  );
}

import { useEffect, useState } from 'react';
import DbAdminLayout from './DbAdminLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import SelectField from '../../components/SelectField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { exportLogs, getLogs } from '../../api/logs.js';

const LEVELS = ['INFO', 'WARN', 'ERROR', 'AUDIT'];

const levelClass = {
  INFO: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  WARN: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-200',
  ERROR: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  AUDIT: 'bg-brand-500/20 text-slate-900 dark:text-white',
};

function LevelBadge({ level }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${levelClass[level] ?? levelClass.INFO}`}>
      {level}
    </span>
  );
}

function formatTime(iso) {
  return new Date(iso).toLocaleString('ru-RU');
}

function downloadCsv(fileName, csv) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export default function LogsPage({ user, onLogout }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState('');
  const [filters, setFilters] = useState({ level: '', from: '', to: '' });

  const change = (event) => setFilters({ ...filters, [event.target.name]: event.target.value });

  async function load() {
    setLoading(true);
    setMessage('');
    try {
      setItems(await getLogs(filters));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function submit(event) {
    event.preventDefault();
    load();
  }

  async function download() {
    setExporting(true);
    setMessage('');
    try {
      const data = await exportLogs(filters);
      downloadCsv(data.fileName, data.csv);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <DbAdminLayout user={user} onLogout={onLogout}>
      <PageHeader title="Журналы СУБД">
        <Button variant="secondary" onClick={download} loading={exporting} className="w-full sm:w-auto">
          CSV
        </Button>
      </PageHeader>

      <Alert>{message}</Alert>

      <form
        onSubmit={submit}
        className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <SelectField id="level" name="level" label="Уровень" value={filters.level} onChange={change}>
          <option value="">Все</option>
          {LEVELS.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </SelectField>
        <TextField id="from" name="from" type="date" label="С" value={filters.from} onChange={change} />
        <TextField id="to" name="to" type="date" label="По" value={filters.to} onChange={change} />
        <div className="flex items-end">
          <Button type="submit" className="w-full">
            Показать
          </Button>
        </div>
      </form>

      {loading ? (
        <Loader fullScreen={false} />
      ) : items.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">Записей за выбранный период нет.</p>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:hidden">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <LevelBadge level={item.level} />
                  <p className="text-xs text-slate-500">{formatTime(item.at)}</p>
                </div>
                <p className="mt-2 font-medium text-slate-900 dark:text-white">{item.message}</p>
                {item.actor && <p className="mt-1 text-sm text-slate-500">{item.actor}</p>}
                {item.details && (
                  <p className="mt-1 truncate text-sm text-slate-500" title={item.details}>
                    {item.details}
                  </p>
                )}
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Время</th>
                  <th className="px-4 py-3 font-medium">Уровень</th>
                  <th className="px-4 py-3 font-medium">Сообщение</th>
                  <th className="px-4 py-3 font-medium">Исполнитель</th>
                  <th className="px-4 py-3 font-medium">Детали</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-400">{formatTime(item.at)}</td>
                    <td className="px-4 py-3">
                      <LevelBadge level={item.level} />
                    </td>
                    <td className="px-4 py-3 text-slate-900 dark:text-white">{item.message}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.actor || '—'}</td>
                    <td className="max-w-xs truncate px-4 py-3 text-slate-500" title={item.details}>
                      {item.details || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </DbAdminLayout>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import { CarThumb } from '../../components/CarPhoto.jsx';
import { getClient, resetClientPassword, updateClient } from '../../api/clients.js';
import { toFieldErrors } from '../../api/client.js';

export default function ClientCardPage({ user, onLogout }) {
  const { confirm, dialog } = useConfirm();
  const { id } = useParams();
  const isMaster = user.role === 'мастер-приёмщик';
  const base = isMaster ? '/master' : '/admin';
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [form, setForm] = useState({ fullName: '', phone: '', email: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  useEffect(() => {
    let cancelled = false;
    getClient(id)
      .then((data) => {
        if (cancelled) return;
        setClient(data);
        setForm({ fullName: data.fullName, phone: data.phone, email: data.email ?? '' });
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
  }, [id]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    try {
      const data = await updateClient(id, form);
      setClient({ ...client, ...data, cars: client.cars });
    } catch (err) {
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setSaving(false);
    }
  }

  async function resetPassword() {
    if (!(await confirm('Выдать клиенту новый временный пароль?', { confirmLabel: 'Сбросить' }))) return;
    setMessage('');
    setTempPassword('');
    try {
      const data = await resetClientPassword(id);
      setTempPassword(data.tempPassword);
      await confirm(
        <>
          Временный пароль:{' '}
          <span className="font-mono font-semibold break-all">{data.tempPassword}</span>
        </>,
        { confirmLabel: 'Понятно', cancelLabel: null },
      );
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title={client?.fullName || 'Клиент'} backTo={`${base}/clients`} backLabel="Клиенты">
        {isMaster && (
          <Button variant="secondary" onClick={resetPassword} className="w-full sm:w-auto">
            Сбросить пароль
          </Button>
        )}
      </PageHeader>

      <Alert>{message}</Alert>
      {tempPassword && (
        <div className="mb-4">
          <Alert tone="success">
            Временный пароль: <span className="font-mono font-semibold">{tempPassword}</span>
          </Alert>
        </div>
      )}

      {loading ? (
        <Loader fullScreen={false} />
      ) : !client ? (
        <p className="text-slate-500">Клиент не найден.</p>
      ) : (
        <div className="grid gap-8 lg:grid-cols-2">
          {isMaster ? (
            <form onSubmit={save} className="flex flex-col gap-4" noValidate>
              <TextField id="fullName" name="fullName" label="ФИО" value={form.fullName} onChange={change} error={errors.fullName} />
              <TextField id="phone" name="phone" type="tel" label="Телефон" value={form.phone} onChange={change} error={errors.phone} />
              <TextField id="email" name="email" type="email" label="Email" value={form.email} onChange={change} error={errors.email} />
              <Button type="submit" loading={saving} className="sm:w-40">
                Сохранить
              </Button>
            </form>
          ) : (
            <dl className="flex flex-col gap-3 text-sm">
              <div>
                <dt className="text-slate-500">Телефон</dt>
                <dd className="font-medium text-slate-900 dark:text-white">{client.phone}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium text-slate-900 dark:text-white">{client.email || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Регистрация</dt>
                <dd className="font-medium text-slate-900 dark:text-white">
                  {new Date(client.createdAt).toLocaleDateString('ru-RU')}
                </dd>
              </div>
            </dl>
          )}

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900 dark:text-white">Автомобили</h2>
              {isMaster && (
                <Button
                  variant="secondary"
                  className="h-9"
                  onClick={() => navigate(`/master/cars/new?clientId=${client.id}`)}
                >
                  Добавить
                </Button>
              )}
            </div>
            {client.cars?.length ? (
              <ul className="flex flex-col gap-2">
                {client.cars.map((car) => (
                  <li key={car.id}>
                    <Link
                      to={`${base}/cars/${car.id}`}
                      className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <CarThumb photoUrl={car.photoUrl} />
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{car.makeModel}</p>
                        <p className="mt-1 text-sm text-slate-500">
                          {car.plateNumber} · VIN {car.vin}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Автомобилей пока нет.</p>
            )}
          </section>
        </div>
      )}
      {dialog}
    </AppLayout>
  );
}

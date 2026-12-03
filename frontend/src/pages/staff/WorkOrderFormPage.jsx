import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import TextAreaField from '../../components/TextAreaField.jsx';
import SelectField from '../../components/SelectField.jsx';
import Alert from '../../components/Alert.jsx';
import { getCars } from '../../api/cars.js';
import { createWorkOrder } from '../../api/workOrders.js';
import { toFieldErrors } from '../../api/client.js';

export default function WorkOrderFormPage({ user, onLogout }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [cars, setCars] = useState([]);
  const [form, setForm] = useState({
    carId: params.get('carId') || '',
    scheduledAt: '',
    complaint: '',
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  useEffect(() => {
    let cancelled = false;
    getCars()
      .then((data) => {
        if (!cancelled) setCars(data);
      })
      .catch((err) => {
        if (!cancelled) setMessage(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    try {
      const order = await createWorkOrder({
        carId: Number(form.carId),
        scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : '',
        complaint: form.complaint,
      });
      navigate(`/master/orders/${order.id}`, { replace: true });
    } catch (err) {
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Запись на визит" backTo="/master/orders" backLabel="Заказ-наряды" />
      <Alert>{message}</Alert>
      {cars.length === 0 ? (
        <p className="text-sm text-slate-500">
          Сначала заведите{' '}
          <Link to="/master/cars/new" className="font-medium text-brand-600 hover:text-brand-700">
            автомобиль
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={submit} className="flex max-w-xl flex-col gap-4" noValidate>
          <SelectField id="carId" name="carId" label="Автомобиль" value={form.carId} onChange={change} error={errors.carId}>
            <option value="">Выберите</option>
            {cars.map((car) => (
              <option key={car.id} value={car.id}>
                {car.makeModel} · {car.plateNumber} · {car.client?.fullName}
              </option>
            ))}
          </SelectField>
          <TextField
            id="scheduledAt"
            name="scheduledAt"
            type="datetime-local"
            label="Дата и время визита"
            value={form.scheduledAt}
            onChange={change}
            error={errors.scheduledAt}
          />
          <TextAreaField
            id="complaint"
            name="complaint"
            label="Жалобы клиента"
            value={form.complaint}
            onChange={change}
            error={errors.complaint}
          />
          <Button type="submit" loading={saving}>
            Записать
          </Button>
        </form>
      )}
    </AppLayout>
  );
}

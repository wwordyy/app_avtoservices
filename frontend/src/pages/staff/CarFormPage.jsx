import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import SelectField from '../../components/SelectField.jsx';
import Alert from '../../components/Alert.jsx';
import { createCar } from '../../api/cars.js';
import { getClients } from '../../api/clients.js';
import { toFieldErrors } from '../../api/client.js';

const emptyForm = { clientId: '', vin: '', plateNumber: '', makeModel: '', mileage: '0' };

export default function CarFormPage({ user, onLogout }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const presetClientId = params.get('clientId') || '';
  const [form, setForm] = useState({ ...emptyForm, clientId: presetClientId });
  const [clients, setClients] = useState([]);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  useEffect(() => {
    let cancelled = false;
    getClients()
      .then((data) => {
        if (!cancelled) setClients(data);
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
      const car = await createCar({
        clientId: Number(form.clientId),
        vin: form.vin,
        plateNumber: form.plateNumber,
        makeModel: form.makeModel,
        mileage: Number(form.mileage) || 0,
      });
      navigate(`/master/cars/${car.id}`, { replace: true });
    } catch (err) {
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Новый автомобиль" backTo="/master/cars" backLabel="Автомобили" />
      <Alert>{message}</Alert>
      <form onSubmit={submit} className="grid max-w-xl gap-4" noValidate>
        <SelectField
          id="clientId"
          name="clientId"
          label="Клиент"
          value={form.clientId}
          onChange={change}
          error={errors.clientId}
        >
          <option value="">Выберите клиента</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.fullName} · {client.phone}
            </option>
          ))}
        </SelectField>
        <TextField
          id="vin"
          name="vin"
          label="VIN"
          hint="17 символов"
          value={form.vin}
          onChange={change}
          error={errors.vin}
        />
        <TextField
          id="plateNumber"
          name="plateNumber"
          label="Госномер"
          value={form.plateNumber}
          onChange={change}
          error={errors.plateNumber}
        />
        <TextField
          id="makeModel"
          name="makeModel"
          label="Марка и модель"
          placeholder="Toyota Camry"
          value={form.makeModel}
          onChange={change}
          error={errors.makeModel}
        />
        <TextField
          id="mileage"
          name="mileage"
          type="number"
          min="0"
          label="Пробег, км"
          value={form.mileage}
          onChange={change}
          error={errors.mileage}
        />
        <Button type="submit" loading={saving}>
          Сохранить
        </Button>
      </form>
    </AppLayout>
  );
}

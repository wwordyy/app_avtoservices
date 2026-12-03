import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import CarPhoto from '../../components/CarPhoto.jsx';
import { getCar, updateCar, uploadCarPhoto } from '../../api/cars.js';
import { toFieldErrors } from '../../api/client.js';

export default function CarCardPage({ user, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const isMaster = user.role === 'мастер-приёмщик';
  const base = isMaster ? '/master' : '/admin';
  const [car, setCar] = useState(null);
  const [form, setForm] = useState({ plateNumber: '', makeModel: '', mileage: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  useEffect(() => {
    let cancelled = false;
    getCar(id)
      .then((data) => {
        if (cancelled) return;
        setCar(data);
        setForm({
          plateNumber: data.plateNumber,
          makeModel: data.makeModel,
          mileage: String(data.mileage),
        });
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
      const data = await updateCar(id, {
        plateNumber: form.plateNumber,
        makeModel: form.makeModel,
        mileage: Number(form.mileage),
      });
      setCar(data);
    } catch (err) {
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setSaving(false);
    }
  }

  async function onPhoto(file) {
    setUploading(true);
    setMessage('');
    try {
      setCar(await uploadCarPhoto(id, file));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title={car?.makeModel || 'Автомобиль'} backTo={`${base}/cars`} backLabel="Автомобили" />
      <Alert>{message}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : !car ? (
        <p className="text-slate-500">Автомобиль не найден.</p>
      ) : (
        <div className="grid max-w-xl gap-4">
          <p className="text-sm text-slate-500">
            Клиент:{' '}
            <Link to={`${base}/clients/${car.client.id}`} className="font-medium text-brand-600 hover:text-brand-700">
              {car.client.fullName}
            </Link>
            <span className="text-slate-400"> · {car.client.phone}</span>
          </p>
          <CarPhoto
            photoUrl={car.photoUrl}
            makeModel={car.makeModel}
            canEdit={isMaster}
            uploading={uploading}
            onFile={onPhoto}
          />
          <p className="font-mono text-sm text-slate-600 dark:text-slate-400">VIN {car.vin}</p>
          {isMaster && (
            <Button variant="secondary" onClick={() => navigate(`/master/orders/new?carId=${car.id}`)}>
              Записать на визит
            </Button>
          )}

          {isMaster ? (
            <form onSubmit={save} className="flex flex-col gap-4" noValidate>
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
              <Button type="submit" loading={saving} className="sm:w-40">
                Сохранить
              </Button>
            </form>
          ) : (
            <dl className="flex flex-col gap-3 text-sm">
              <div>
                <dt className="text-slate-500">Госномер</dt>
                <dd className="font-medium text-slate-900 dark:text-white">{car.plateNumber}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Пробег</dt>
                <dd className="font-medium text-slate-900 dark:text-white">{car.mileage} км</dd>
              </div>
            </dl>
          )}
        </div>
      )}
    </AppLayout>
  );
}

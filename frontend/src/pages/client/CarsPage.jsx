import { useEffect, useState } from 'react';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import CarPhoto from '../../components/CarPhoto.jsx';
import { createCar, getCars, uploadCarPhoto } from '../../api/cars.js';
import { toFieldErrors } from '../../api/client.js';

const emptyForm = { vin: '', plateNumber: '', makeModel: '', mileage: '0' };

export default function ClientCarsPage({ user, onLogout }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState(null);
  const [open, setOpen] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function load() {
    setItems(await getCars());
  }

  useEffect(() => {
    let cancelled = false;
    getCars()
      .then((data) => {
        if (!cancelled) setItems(data);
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

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    try {
      await createCar({
        vin: form.vin,
        plateNumber: form.plateNumber,
        makeModel: form.makeModel,
        mileage: Number(form.mileage) || 0,
      });
      setForm(emptyForm);
      setOpen(false);
      await load();
    } catch (err) {
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setSaving(false);
    }
  }

  async function onPhoto(carId, file) {
    setUploadingId(carId);
    setMessage('');
    try {
      const data = await uploadCarPhoto(carId, file);
      setItems((list) => list.map((item) => (item.id === carId ? data : item)));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setUploadingId(null);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Мои автомобили" backTo="/client" backLabel="Главная">
        <Button onClick={() => setOpen(true)} className="w-full sm:w-auto">
          Добавить
        </Button>
      </PageHeader>

      <Alert>{message}</Alert>

      {open && (
        <form
          onSubmit={submit}
          className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900"
          noValidate
        >
          <TextField id="vin" name="vin" label="VIN" hint="17 символов" value={form.vin} onChange={change} error={errors.vin} />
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
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" loading={saving}>
              Сохранить
            </Button>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Отмена
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <Loader fullScreen={false} />
      ) : items.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">У вас пока нет автомобилей. Добавьте первый.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <CarPhoto
                photoUrl={item.photoUrl}
                makeModel={item.makeModel}
                canEdit
                uploading={uploadingId === item.id}
                onFile={(file) => onPhoto(item.id, file)}
              />
              <h2 className="mt-3 font-semibold text-slate-900 dark:text-white">{item.makeModel}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{item.plateNumber}</p>
              <p className="mt-1 font-mono text-xs text-slate-500">VIN {item.vin}</p>
              <p className="mt-2 text-sm text-slate-500">{item.mileage} км</p>
            </article>
          ))}
        </div>
      )}
    </AppLayout>
  );
}

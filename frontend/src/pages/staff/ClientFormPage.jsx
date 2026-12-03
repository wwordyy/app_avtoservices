import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import ConsentField from '../../components/ConsentField.jsx';
import { createClient } from '../../api/clients.js';
import { toFieldErrors } from '../../api/client.js';

const emptyForm = { fullName: '', phone: '', email: '', personalDataConsent: false };

export default function ClientFormPage({ user, onLogout }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [createdId, setCreatedId] = useState(null);
  const [saving, setSaving] = useState(false);

  const change = (e) => {
    const { name, type, checked, value } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    try {
      const client = await createClient(form);
      setCreatedId(client.id);
      setTempPassword(client.tempPassword);
    } catch (err) {
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Новый клиент" backTo="/master/clients" backLabel="Клиенты" />
      <Alert>{message}</Alert>
      {tempPassword ? (
        <div className="flex flex-col gap-4">
          <Alert tone="success">
            Клиент создан. Временный пароль для входа в ЛК:{' '}
            <span className="font-mono font-semibold">{tempPassword}</span>
            . Сообщите его клиенту — повторно пароль не показывается.
          </Alert>
          <Button onClick={() => navigate(`/master/clients/${createdId}`)}>К карточке клиента</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex max-w-xl flex-col gap-4" noValidate>
          <TextField
            id="fullName"
            name="fullName"
            label="ФИО"
            value={form.fullName}
            onChange={change}
            error={errors.fullName}
          />
          <TextField
            id="phone"
            name="phone"
            type="tel"
            label="Телефон"
            placeholder="+79991234567"
            value={form.phone}
            onChange={change}
            error={errors.phone}
          />
          <TextField
            id="email"
            name="email"
            type="email"
            label="Email"
            hint="Необязательно"
            value={form.email}
            onChange={change}
            error={errors.email}
          />
          <ConsentField
            id="personalDataConsent"
            checked={form.personalDataConsent}
            onChange={change}
            error={errors.personalDataConsent}
          >
            Клиент дал согласие на обработку персональных данных
          </ConsentField>
          <Button type="submit" loading={saving}>
            Создать
          </Button>
        </form>
      )}
    </AppLayout>
  );
}

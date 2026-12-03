import { useState } from 'react';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import TextField from '../../components/TextField.jsx';
import Button from '../../components/Button.jsx';
import Alert from '../../components/Alert.jsx';
import { changePassword } from '../../api/auth.js';
import { toFieldErrors } from '../../api/client.js';

const emptyForm = { currentPassword: '', newPassword: '', newPasswordConfirm: '' };

export default function ChangePasswordPage({ user, onLogout, onChanged }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const forced = Boolean(user.mustChangePassword);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setMessage('');
    if (form.newPassword !== form.newPasswordConfirm) {
      setErrors({ newPasswordConfirm: 'Пароли не совпадают' });
      return;
    }
    setSaving(true);
    try {
      onChanged(await changePassword(form));
    } catch (err) {
      setErrors(toFieldErrors(err.errors ?? []));
      setMessage(err.errors?.length ? '' : err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Смена пароля" />
      {forced && (
        <div className="mb-4">
          <Alert tone="warning">Вход по временному паролю. Задайте новый, чтобы продолжить работу.</Alert>
        </div>
      )}
      <Alert>{message}</Alert>
      <form onSubmit={submit} className="flex max-w-md flex-col gap-4" noValidate>
        <TextField
          id="currentPassword"
          name="currentPassword"
          type="password"
          label="Текущий пароль"
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={change}
          error={errors.currentPassword}
        />
        <TextField
          id="newPassword"
          name="newPassword"
          type="password"
          label="Новый пароль"
          hint="Не меньше 8 символов"
          autoComplete="new-password"
          value={form.newPassword}
          onChange={change}
          error={errors.newPassword}
        />
        <TextField
          id="newPasswordConfirm"
          name="newPasswordConfirm"
          type="password"
          label="Повторите новый пароль"
          autoComplete="new-password"
          value={form.newPasswordConfirm}
          onChange={change}
          error={errors.newPasswordConfirm}
        />
        <Button type="submit" loading={saving} className="sm:w-40">
          Сохранить
        </Button>
      </form>
    </AppLayout>
  );
}

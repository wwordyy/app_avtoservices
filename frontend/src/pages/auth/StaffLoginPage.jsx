import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout.jsx';
import TextField from '../../components/TextField.jsx';
import Button from '../../components/Button.jsx';
import Alert from '../../components/Alert.jsx';
import { loginStaff } from '../../api/auth.js';
import { toFieldErrors } from '../../api/client.js';

export default function StaffLoginPage({ onLogin }) {
  const [form, setForm] = useState({ login: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setMessage('');
    try {
      onLogin(await loginStaff(form));
    } catch (err) {
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Вход для сотрудников"
      subtitle="Используйте логин, выданный администратором"
      footer={
        <Link to="/login" className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
          Я клиент
        </Link>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Alert>{message}</Alert>
        <TextField
          id="login"
          name="login"
          label="Логин"
          autoComplete="username"
          value={form.login}
          onChange={change}
          error={errors.login}
        />
        <TextField
          id="password"
          name="password"
          type="password"
          label="Пароль"
          autoComplete="current-password"
          value={form.password}
          onChange={change}
          error={errors.password}
        />
        <Button type="submit" loading={loading} className="mt-2 w-full">
          Войти
        </Button>
      </form>
    </AuthLayout>
  );
}

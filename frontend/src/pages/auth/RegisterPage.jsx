import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout.jsx';
import TextField from '../../components/TextField.jsx';
import Button from '../../components/Button.jsx';
import Alert from '../../components/Alert.jsx';
import ConsentField from '../../components/ConsentField.jsx';
import { loginClient, register } from '../../api/auth.js';
import { toFieldErrors } from '../../api/client.js';

const initialForm = {
  fullName: '',
  phone: '',
  email: '',
  password: '',
  passwordConfirm: '',
  personalDataConsent: false,
};

export default function RegisterPage({ onLogin }) {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => {
    const { name, type, checked, value } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setMessage('');

    if (form.password !== form.passwordConfirm) {
      setErrors({ passwordConfirm: 'Пароли не совпадают' });
      return;
    }

    setLoading(true);
    try {
      const { fullName, phone, email, password, personalDataConsent } = form;
      const client = await register({ fullName, phone, email, password, personalDataConsent });
      onLogin(await loginClient({ login: client.phone, password: form.password }));
    } catch (err) {
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Регистрация"
      subtitle="Создайте личный кабинет клиента"
      footer={
        <p>
          Уже есть аккаунт?{' '}
          <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
            Войти
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Alert>{message}</Alert>
        <TextField
          id="fullName"
          name="fullName"
          label="ФИО"
          placeholder="Иванов Иван Иванович"
          autoComplete="name"
          value={form.fullName}
          onChange={change}
          error={errors.fullName}
        />
        <TextField
          id="phone"
          name="phone"
          type="tel"
          label="Телефон"
          placeholder="+7 999 123-45-67"
          autoComplete="tel"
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
          placeholder="ivan@mail.ru"
          autoComplete="email"
          value={form.email}
          onChange={change}
          error={errors.email}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="password"
            name="password"
            type="password"
            label="Пароль"
            hint="Не менее 8 символов"
            autoComplete="new-password"
            value={form.password}
            onChange={change}
            error={errors.password}
          />
          <TextField
            id="passwordConfirm"
            name="passwordConfirm"
            type="password"
            label="Повторите пароль"
            autoComplete="new-password"
            value={form.passwordConfirm}
            onChange={change}
            error={errors.passwordConfirm}
          />
        </div>
        <ConsentField
          id="personalDataConsent"
          checked={form.personalDataConsent}
          onChange={change}
          error={errors.personalDataConsent}
        >
          Я согласен на обработку персональных данных
        </ConsentField>
        <Button type="submit" loading={loading} className="mt-2 w-full">
          Зарегистрироваться
        </Button>
      </form>
    </AuthLayout>
  );
}

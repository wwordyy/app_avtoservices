import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout.jsx';
import TextField from '../../components/TextField.jsx';
import Button from '../../components/Button.jsx';
import Alert from '../../components/Alert.jsx';
import { forgotPassword } from '../../api/auth.js';
import { toFieldErrors } from '../../api/client.js';

export default function ForgotPasswordPage() {
  const [login, setLogin] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setMessage('');
    setTempPassword('');
    try {
      const data = await forgotPassword({ login });
      setTempPassword(data.tempPassword);
    } catch (err) {
      setErrors(toFieldErrors(err.errors));
      setMessage(err.errors.length ? '' : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Восстановление пароля"
      subtitle="Укажите телефон или email — выдадим временный пароль"
      footer={
        <Link to="/login" className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
          Вернуться ко входу
        </Link>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Alert>{message}</Alert>
        {tempPassword && (
          <Alert tone="success">
            Временный пароль: <span className="font-mono font-semibold break-all">{tempPassword}</span>
            . Войдите с ним и сразу задайте новый.
          </Alert>
        )}
        <TextField
          id="login"
          name="login"
          label="Телефон или email"
          placeholder="+7 999 123-45-67"
          autoComplete="username"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          error={errors.login}
        />
        <Button type="submit" loading={loading} className="mt-2 w-full">
          Получить пароль
        </Button>
      </form>
    </AuthLayout>
  );
}

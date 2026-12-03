import { useEffect, useState } from 'react';
import DbAdminLayout from './DbAdminLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import SelectField from '../../components/SelectField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import ConsentField from '../../components/ConsentField.jsx';
import { useConfirm } from '../../components/ConfirmDialog.jsx';
import {
  banUser,
  createRole,
  createUser,
  deleteRole,
  deleteUser,
  getRoles,
  getUsers,
  resetUserPassword,
  unbanUser,
  updateUser,
} from '../../api/users.js';
import { getSettings, updateSettings } from '../../api/settings.js';
import {
  banClient,
  decryptClient,
  forgetClient,
  resetPrivacyClientPassword,
  searchPrivacyClients,
  unbanClient,
} from '../../api/privacy.js';
import { toFieldErrors } from '../../api/client.js';
import EncryptedText from './EncryptedText.jsx';

const emptyForm = {
  fullName: '',
  login: '',
  roleId: '',
  specialization: '',
  ratePerHour: '',
  personalDataConsent: false,
};

const emptyRoleForm = { name: '', access: 'мастер-приёмщик' };

const ACCESS_OPTIONS = [
  { value: 'администратор', label: 'администратор' },
  { value: 'мастер-приёмщик', label: 'мастер-приёмщик' },
  { value: 'механик', label: 'механик' },
  { value: 'кладовщик', label: 'кладовщик' },
];

const ALGO_OPTIONS = [
  { value: 'bcrypt', label: 'bcrypt' },
  { value: 'scrypt', label: 'scrypt' },
];

const DECRYPT_PROMPT = 'Вы точно хотите расшифровать данные?';

function clientLabel(item) {
  if (item.decrypted && item.fullName) return item.fullName;
  return `клиент #${item.id}`;
}

export default function UsersPage({ user, onLogout }) {
  const { confirm, dialog } = useConfirm();
  const [items, setItems] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingRole, setSavingRole] = useState(false);
  const [savingAlgo, setSavingAlgo] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState('');
  const [errors, setErrors] = useState({});
  const [roleErrors, setRoleErrors] = useState({});
  const [form, setForm] = useState(emptyForm);
  const [roleForm, setRoleForm] = useState(emptyRoleForm);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [passwordAlgo, setPasswordAlgo] = useState('bcrypt');
  const [privacyQuery, setPrivacyQuery] = useState('');
  const [privacyItems, setPrivacyItems] = useState([]);
  const [privacyLoading, setPrivacyLoading] = useState(false);

  const assignableRoles = roles.filter((role) => role.name !== 'администратор БД');
  const selectedRole = roles.find((role) => String(role.id) === String(form.roleId));
  const isMechanic = (selectedRole?.access || selectedRole?.name) === 'механик';

  const change = (e) => {
    const { name, type, checked, value } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };
  const changeRole = (e) => setRoleForm({ ...roleForm, [e.target.name]: e.target.value });

  async function load() {
    const [users, roleList, settings, clients] = await Promise.all([
      getUsers(),
      getRoles(),
      getSettings(),
      searchPrivacyClients(''),
    ]);
    setItems(users);
    setRoles(roleList);
    setPasswordAlgo(settings.passwordAlgo);
    setPrivacyItems(clients);
  }

  useEffect(() => {
    let cancelled = false;
    load()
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

  function startCreate() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      roleId: assignableRoles[0] ? String(assignableRoles[0].id) : '',
    });
    setErrors({});
    setMessage('');
    setSuccess('');
    setOpen(true);
    setRoleOpen(false);
  }

  async function revealClient(item) {
    if (item.decrypted) return item;
    if (!(await confirm(DECRYPT_PROMPT, { confirmLabel: 'Расшифровать' }))) return null;
    const data = await decryptClient(item.id);
    setPrivacyItems((list) => list.map((row) => (row.id === data.id ? { ...row, ...data } : row)));
    return data;
  }

  async function startEdit(item) {
    setEditingId(item.id);
    setForm({
      fullName: item.fullName,
      login: item.login,
      roleId: String(item.role.id),
      specialization: item.mechanic?.specialization ?? '',
      ratePerHour: item.mechanic?.ratePerHour != null ? String(item.mechanic.ratePerHour) : '',
      personalDataConsent: false,
    });
    setErrors({});
    setMessage('');
    setSuccess('');
    setOpen(true);
    setRoleOpen(false);
  }

  function payload() {
    const data = {
      fullName: form.fullName,
      login: form.login,
      roleId: Number(form.roleId),
    };
    if (!editingId) data.personalDataConsent = form.personalDataConsent;
    if (isMechanic) {
      data.specialization = form.specialization;
      data.ratePerHour = form.ratePerHour === '' ? undefined : Number(form.ratePerHour);
    }
    return data;
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    setSuccess('');
    try {
      if (editingId) {
        await updateUser(editingId, payload());
        setSuccess('Сотрудник сохранён');
      } else {
        const created = await createUser(payload());
        setSuccess(`Создан. Временный пароль: ${created.tempPassword}`);
      }
      setOpen(false);
      await load();
    } catch (err) {
      setErrors(toFieldErrors(err.errors ?? []));
      setMessage(err.errors?.length ? '' : err.message);
    } finally {
      setSaving(false);
    }
  }

  async function submitRole(e) {
    e.preventDefault();
    setSavingRole(true);
    setRoleErrors({});
    setMessage('');
    setSuccess('');
    try {
      await createRole(roleForm);
      setSuccess('Роль создана');
      setRoleOpen(false);
      setRoleForm(emptyRoleForm);
      await load();
    } catch (err) {
      setRoleErrors(toFieldErrors(err.errors ?? []));
      setMessage(err.errors?.length ? '' : err.message);
    } finally {
      setSavingRole(false);
    }
  }

  async function saveAlgo(e) {
    e.preventDefault();
    setSavingAlgo(true);
    setMessage('');
    setSuccess('');
    try {
      const settings = await updateSettings({ passwordAlgo });
      setPasswordAlgo(settings.passwordAlgo);
      setSuccess('Способ хеширования сохранён. Действует на новые пароли.');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSavingAlgo(false);
    }
  }

  async function remove(item) {
    if (!(await confirm(`Удалить сотрудника «${item.login}»?`, { confirmLabel: 'Удалить' }))) return;
    setMessage('');
    setSuccess('');
    try {
      await deleteUser(item.id);
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function ban(item) {
    const reason = await confirm(`Заблокировать сотрудника «${item.login}»?`, {
      confirmLabel: 'Забанить',
      reasonLabel: 'Причина',
    });
    if (!reason) return;
    setMessage('');
    setSuccess('');
    try {
      await banUser(item.id, { reason });
      setSuccess(`Сотрудник «${item.login}» заблокирован`);
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function unban(item) {
    if (!(await confirm(`Разблокировать сотрудника «${item.login}»?`, { confirmLabel: 'Разбанить' }))) return;
    setMessage('');
    setSuccess('');
    try {
      await unbanUser(item.id);
      setSuccess(`Сотрудник «${item.login}» разблокирован`);
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function removeRole(role) {
    if (!(await confirm(`Удалить роль «${role.name}»?`, { confirmLabel: 'Удалить' }))) return;
    setMessage('');
    setSuccess('');
    try {
      await deleteRole(role.id);
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function resetPassword(item) {
    if (!(await confirm(`Сбросить пароль сотрудника «${item.login}»?`, { confirmLabel: 'Сбросить' }))) return;
    setMessage('');
    setSuccess('');
    try {
      const result = await resetUserPassword(item.id);
      setSuccess(`Временный пароль: ${result.tempPassword}`);
      await load();
      await confirm(
        <>
          Временный пароль:{' '}
          <span className="font-mono font-semibold break-all">{result.tempPassword}</span>
        </>,
        { confirmLabel: 'Понятно', cancelLabel: null },
      );
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function searchPrivacy(event) {
    event.preventDefault();
    setPrivacyLoading(true);
    setMessage('');
    try {
      const query = privacyQuery.trim();
      if (query && query.length < 3) {
        setMessage('Для поиска введите не меньше 3 символов');
        return;
      }
      setPrivacyItems(await searchPrivacyClients(query));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setPrivacyLoading(false);
    }
  }

  async function resetClientPassword(item) {
    const label = clientLabel(item);
    if (!(await confirm(`Сбросить пароль клиента «${label}»?`, { confirmLabel: 'Сбросить' }))) return;
    setMessage('');
    setSuccess('');
    try {
      const result = await resetPrivacyClientPassword(item.id);
      setSuccess(`Временный пароль: ${result.tempPassword}`);
      await confirm(
        <>
          Временный пароль:{' '}
          <span className="font-mono font-semibold break-all">{result.tempPassword}</span>
        </>,
        { confirmLabel: 'Понятно', cancelLabel: null },
      );
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function banPrivacyClient(item) {
    const label = clientLabel(item);
    const reason = await confirm(`Заблокировать клиента «${label}»?`, {
      confirmLabel: 'Забанить',
      reasonLabel: 'Причина',
    });
    if (!reason) return;
    setMessage('');
    setSuccess('');
    try {
      await banClient(item.id, { reason });
      setSuccess(`Клиент «${label}» заблокирован`);
      setPrivacyItems(await searchPrivacyClients(privacyQuery.trim()));
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function unbanPrivacyClient(item) {
    const label = clientLabel(item);
    if (!(await confirm(`Разблокировать клиента «${label}»?`, { confirmLabel: 'Разбанить' }))) return;
    setMessage('');
    setSuccess('');
    try {
      await unbanClient(item.id);
      setSuccess(`Клиент «${label}» разблокирован`);
      setPrivacyItems(await searchPrivacyClients(privacyQuery.trim()));
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function removeClient(item) {
    if (item.hasOrders) return;
    const label = clientLabel(item);
    if (!(await confirm(`Удалить клиента «${label}»?`, { confirmLabel: 'Удалить' }))) return;
    setMessage('');
    setSuccess('');
    try {
      await forgetClient(item.id);
      setSuccess('Карточка клиента удалена');
      setPrivacyItems(await searchPrivacyClients(privacyQuery.trim()));
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <DbAdminLayout user={user} onLogout={onLogout}>
      <PageHeader title="Пользователи и роли">
        <Button
          variant="secondary"
          onClick={() => {
            setRoleOpen(true);
            setOpen(false);
            setRoleErrors({});
          }}
          className="w-full sm:w-auto"
        >
          Новая роль
        </Button>
        <Button onClick={startCreate} className="w-full sm:w-auto">
          Добавить
        </Button>
      </PageHeader>

      <Alert>{message}</Alert>
      <Alert tone="success">{success}</Alert>

      <form
        onSubmit={saveAlgo}
        className="mb-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:max-w-xs sm:flex-1">
            <SelectField
              id="passwordAlgo"
              name="passwordAlgo"
              label="Хеширование паролей"
              value={passwordAlgo}
              onChange={(e) => setPasswordAlgo(e.target.value)}
            >
              {ALGO_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectField>
          </div>
          <Button type="submit" loading={savingAlgo} className="h-11 w-full sm:w-auto">
            Сохранить
          </Button>
        </div>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">Действует на новые пароли</p>
      </form>

      {roleOpen && (
        <form
          onSubmit={submitRole}
          className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900"
          noValidate
        >
          <TextField
            id="roleName"
            name="name"
            label="Название роли"
            value={roleForm.name}
            onChange={changeRole}
            error={roleErrors.name}
          />
          <SelectField
            id="access"
            name="access"
            label="Права как у"
            value={roleForm.access}
            onChange={changeRole}
            error={roleErrors.access}
          >
            {ACCESS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" loading={savingRole} className="flex-1 sm:flex-none">
              Создать роль
            </Button>
            <Button type="button" variant="secondary" onClick={() => setRoleOpen(false)} className="flex-1 sm:flex-none">
              Отмена
            </Button>
          </div>
        </form>
      )}

      {open && (
        <form
          onSubmit={submit}
          className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900"
          noValidate
        >
          <TextField
            id="fullName"
            name="fullName"
            label="ФИО"
            value={form.fullName}
            onChange={change}
            error={errors.fullName}
          />
          <TextField
            id="login"
            name="login"
            label="Логин"
            value={form.login}
            onChange={change}
            error={errors.login}
          />
          <SelectField id="roleId" name="roleId" label="Роль" value={form.roleId} onChange={change} error={errors.roleId}>
            {assignableRoles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </SelectField>
          {isMechanic && (
            <>
              <TextField
                id="specialization"
                name="specialization"
                label="Специализация"
                hint="Необязательно"
                value={form.specialization}
                onChange={change}
                error={errors.specialization}
              />
              <TextField
                id="ratePerHour"
                name="ratePerHour"
                label="Ставка в час"
                type="number"
                value={form.ratePerHour}
                onChange={change}
                error={errors.ratePerHour}
              />
            </>
          )}
          {!editingId && (
            <div className="sm:col-span-2">
              <ConsentField
                id="personalDataConsent"
                checked={form.personalDataConsent}
                onChange={change}
                error={errors.personalDataConsent}
              >
                Сотрудник дал согласие на обработку персональных данных
              </ConsentField>
            </div>
          )}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" loading={saving} className="flex-1 sm:flex-none">
              Сохранить
            </Button>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} className="flex-1 sm:flex-none">
              Отмена
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <Loader fullScreen={false} />
      ) : (
        <>
          <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">Роли</h2>
          <div className="mb-8 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Название</th>
                  <th className="px-4 py-3 font-medium">Права</th>
                  <th className="px-4 py-3 font-medium">Сотрудников</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="px-4 py-3 text-slate-900 dark:text-white">{role.name}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{role.access}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{role.usersCount}</td>
                    <td className="px-4 py-3 text-right">
                      {!role.system && (
                        <button type="button" className="text-red-600 hover:text-red-700" onClick={() => removeRole(role)}>
                          Удалить
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">Сотрудники</h2>
          <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
            ФИО видно полностью. Пароли хранятся только как хеш.
          </p>
          {items.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400">Сотрудников пока нет.</p>
          ) : (
            <>
              <div className="flex flex-col gap-3 lg:hidden">
                {items.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <h2 className="font-semibold text-slate-900 dark:text-white">{item.fullName}</h2>
                    <p className="mt-1 text-sm text-slate-500">{item.login}</p>
                    <p className="mt-1 text-sm text-slate-500">{item.role.name}</p>
                    {item.bannedAt && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                        заблокирован{item.banReason ? `: ${item.banReason}` : ''}
                      </p>
                    )}
                    {item.mechanic && (
                      <p className="mt-1 text-sm text-slate-500">
                        {item.mechanic.specialization || 'без специализации'} · {item.mechanic.ratePerHour} ₽/ч
                      </p>
                    )}
                    {item.role.name !== 'администратор БД' && (
                      <div className="mt-3 flex flex-wrap gap-2" onClick={(event) => event.stopPropagation()}>
                        <Button variant="secondary" className="h-9 flex-1" onClick={() => startEdit(item)}>
                          Изменить
                        </Button>
                        <Button variant="secondary" className="h-9 flex-1" onClick={() => resetPassword(item)}>
                          Сбросить пароль
                        </Button>
                        {item.bannedAt ? (
                          <Button variant="secondary" className="h-9 flex-1" onClick={() => unban(item)}>
                            Разбанить
                          </Button>
                        ) : (
                          <Button variant="secondary" className="h-9 flex-1" onClick={() => ban(item)}>
                            Забанить
                          </Button>
                        )}
                        <Button variant="secondary" className="h-9 flex-1" onClick={() => remove(item)}>
                          Удалить
                        </Button>
                      </div>
                    )}
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">ФИО</th>
                      <th className="px-4 py-3 font-medium">Логин</th>
                      <th className="px-4 py-3 font-medium">Роль</th>
                      <th className="px-4 py-3 font-medium">Механик</th>
                      <th className="px-4 py-3 font-medium" />
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                        <td className="px-4 py-3 text-slate-900 dark:text-white">
                          <p>{item.fullName}</p>
                          {item.bannedAt && (
                            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                              заблокирован{item.banReason ? `: ${item.banReason}` : ''}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.login}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.role.name}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {item.mechanic
                            ? `${item.mechanic.specialization || '—'} · ${item.mechanic.ratePerHour} ₽/ч`
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap" onClick={(event) => event.stopPropagation()}>
                          {item.role.name !== 'администратор БД' && (
                            <div className="inline-flex items-center justify-end gap-3">
                              <button
                                type="button"
                                className="text-brand-600 hover:text-brand-700"
                                onClick={() => startEdit(item)}
                              >
                                Изменить
                              </button>
                              <button
                                type="button"
                                className="text-brand-600 hover:text-brand-700"
                                onClick={() => resetPassword(item)}
                              >
                                Сбросить пароль
                              </button>
                              {item.bannedAt ? (
                                <button
                                  type="button"
                                  className="text-brand-600 hover:text-brand-700"
                                  onClick={() => unban(item)}
                                >
                                  Разбанить
                                </button>
                              ) : (
                                <button type="button" className="text-red-600 hover:text-red-700" onClick={() => ban(item)}>
                                  Забанить
                                </button>
                              )}
                              <button type="button" className="text-red-600 hover:text-red-700" onClick={() => remove(item)}>
                                Удалить
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <h2 className="mt-8 mb-3 text-lg font-semibold text-slate-900 dark:text-white">Клиенты</h2>
          <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
            Активный клиент входил за последние 7 дней и не заблокирован: ФИО, телефон и email открыты. У неактивных
            эти поля зашифрованы — нажмите на строку, чтобы расшифровать. Если клиент забыл пароль — сбросить его:
            сверху появится временный. Заблокировать можно с указанием причины. Если нарядов нет — можно удалить
            карточку.
          </p>
          <form
            onSubmit={searchPrivacy}
            className="mb-4 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex-1">
              <TextField
                id="privacyQuery"
                label="Поиск клиента"
                hint="Не меньше 3 символов: ФИО, телефон или email"
                value={privacyQuery}
                onChange={(e) => setPrivacyQuery(e.target.value)}
              />
            </div>
            <Button type="submit" variant="secondary" loading={privacyLoading} className="w-full sm:w-auto">
              Найти
            </Button>
          </form>
          {privacyItems.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400">Клиентов пока нет.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Клиент</th>
                    <th className="px-4 py-3 font-medium">Телефон</th>
                    <th className="px-4 py-3 font-medium">Наряды</th>
                    <th className="px-4 py-3 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {privacyItems.map((item) => (
                    <tr
                      key={item.id}
                      className={`border-b border-slate-100 last:border-0 dark:border-slate-800 ${
                        item.decrypted
                          ? ''
                          : 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                      onClick={() => revealClient(item).catch((err) => setMessage(err.message))}
                    >
                      <td className="px-4 py-3">
                        <p className="text-slate-900 dark:text-white">
                          <EncryptedText value={item.fullName} revealed={item.decrypted} />
                        </p>
                        <p className="text-slate-500">
                          <EncryptedText value={item.email} revealed={item.decrypted} />
                        </p>
                        <p className={`mt-1 text-xs ${item.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                          {item.active ? 'активен' : 'неактивен'}
                        </p>
                        {item.bannedAt && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            заблокирован{item.banReason ? `: ${item.banReason}` : ''}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                        <EncryptedText value={item.phone} revealed={item.decrypted} />
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.hasOrders ? 'есть' : 'нет'}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap" onClick={(event) => event.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-3">
                          <button
                            type="button"
                            className="text-brand-600 hover:text-brand-700"
                            onClick={() => resetClientPassword(item)}
                          >
                            Сбросить пароль
                          </button>
                          {item.bannedAt ? (
                            <button
                              type="button"
                              className="text-brand-600 hover:text-brand-700"
                              onClick={() => unbanPrivacyClient(item)}
                            >
                              Разбанить
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="text-red-600 hover:text-red-700"
                              onClick={() => banPrivacyClient(item)}
                            >
                              Забанить
                            </button>
                          )}
                          {!item.hasOrders && (
                            <button
                              type="button"
                              className="text-red-600 hover:text-red-700"
                              onClick={() => removeClient(item)}
                            >
                              Удалить
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {dialog}
    </DbAdminLayout>
  );
}

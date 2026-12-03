
export const ROLES = Object.freeze({
  ADMIN: 'администратор',
  DB_ADMIN: 'администратор БД',
  MASTER: 'мастер-приёмщик',
  MECHANIC: 'механик',
  STOREKEEPER: 'кладовщик',
});

export const ASSIGNABLE_ACCESS = Object.freeze([
  ROLES.ADMIN,
  ROLES.MASTER,
  ROLES.MECHANIC,
  ROLES.STOREKEEPER,
]);

export const ACCOUNT_TYPES = Object.freeze({
  STAFF: 'staff',
  CLIENT: 'client',
});

export function roleAccess(role) {
  return role?.access || role?.name;
}

export function isSystemRoleName(name) {
  return Object.values(ROLES).includes(name);
}

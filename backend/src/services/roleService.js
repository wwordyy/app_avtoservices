import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { ASSIGNABLE_ACCESS, isSystemRoleName, ROLES } from '../utils/roles.js';

function present(role) {
  return {
    id: role.id,
    name: role.name,
    access: role.access,
    system: isSystemRoleName(role.name),
    usersCount: role._count?.users ?? 0,
  };
}

export async function getAll() {
  const roles = await prisma.role.findMany({
    include: { _count: { select: { users: true } } },
    orderBy: { id: 'asc' },
  });
  return roles.map(present);
}

export async function getById(id) {
  const role = await prisma.role.findUnique({
    where: { id },
    include: { _count: { select: { users: true } } },
  });
  if (!role) {
    throw new HttpError(404, 'Роль не найдена');
  }
  return role;
}

export async function create({ name, access }) {
  if (isSystemRoleName(name)) {
    throw new HttpError(400, 'Такая системная роль уже есть');
  }
  if (!ASSIGNABLE_ACCESS.includes(access)) {
    throw new HttpError(400, 'Выберите, чьи права копировать');
  }
  const existing = await prisma.role.findUnique({ where: { name } });
  if (existing) {
    throw new HttpError(409, 'Роль с таким названием уже есть');
  }
  const role = await prisma.role.create({
    data: { name, access },
    include: { _count: { select: { users: true } } },
  });
  return present(role);
}

export async function remove(id) {
  const role = await getById(id);
  if (isSystemRoleName(role.name) || role.name === ROLES.DB_ADMIN) {
    throw new HttpError(403, 'Системную роль нельзя удалить');
  }
  if (role._count.users) {
    throw new HttpError(409, 'Нельзя удалить: роль назначена сотрудникам');
  }
  await prisma.role.delete({ where: { id } });
  return present(role);
}

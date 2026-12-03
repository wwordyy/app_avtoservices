import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { generateTempPassword, hashPassword } from '../utils/password.js';
import { roleAccess, ROLES } from '../utils/roles.js';
import { decryptPii } from '../utils/pii.js';

const userInclude = {
  role: { select: { id: true, name: true, access: true } },
  mechanic: { select: { id: true, specialization: true, ratePerHour: true } },
};

export function present(user) {
  return {
    id: user.id,
    fullName: decryptPii(user.fullName),
    login: user.login,
    createdAt: user.createdAt,
    bannedAt: user.bannedAt,
    banReason: user.banReason,
    role: { ...user.role, access: roleAccess(user.role) },
    mechanic: user.mechanic
      ? {
          id: user.mechanic.id,
          specialization: user.mechanic.specialization,
          ratePerHour: Number(user.mechanic.ratePerHour),
        }
      : null,
  };
}

export function getRoles() {
  return prisma.role.findMany({ orderBy: { id: 'asc' } });
}

async function getRole(roleId) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) {
    throw new HttpError(400, 'Роль не найдена');
  }
  if (role.name === ROLES.DB_ADMIN || roleAccess(role) === ROLES.DB_ADMIN) {
    throw new HttpError(400, 'Учётную запись администратора БД нельзя создать или назначить через интерфейс');
  }
  return role;
}

function mechanicData(role, specialization, ratePerHour) {
  if (roleAccess(role) !== ROLES.MECHANIC) return null;
  if (ratePerHour == null || ratePerHour === '') {
    throw new HttpError(400, 'Для механика укажите ставку в час');
  }
  const rate = Number(ratePerHour);
  if (!Number.isFinite(rate) || rate < 0) {
    throw new HttpError(400, 'Ставка не может быть отрицательной');
  }
  return {
    specialization: specialization?.trim() || null,
    ratePerHour: rate,
  };
}

export async function getAll() {
  const users = await prisma.user.findMany({
    include: userInclude,
    orderBy: { id: 'asc' },
  });
  return users.map((user) => present(user));
}

export async function presentDecrypted(id) {
  return present(await getById(id));
}

export async function getById(id) {
  const user = await prisma.user.findUnique({ where: { id }, include: userInclude });
  if (!user) {
    throw new HttpError(404, 'Сотрудник не найден');
  }
  return user;
}

export async function create({ fullName, login, roleId, specialization, ratePerHour, personalDataConsent }) {
  if (!personalDataConsent) {
    throw new HttpError(400, 'Нужно согласие сотрудника на обработку персональных данных');
  }
  const role = await getRole(roleId);
  const mechanic = mechanicData(role, specialization, ratePerHour);
  const existing = await prisma.user.findUnique({ where: { login } });
  if (existing) {
    throw new HttpError(409, 'Логин уже занят');
  }

  const tempPassword = generateTempPassword();
  const user = await prisma.user.create({
    data: {
      fullName,
      login,
      passwordHash: await hashPassword(tempPassword),
      mustChangePassword: true,
      roleId: role.id,
      pdConsentAt: new Date(),
      ...(mechanic ? { mechanic: { create: mechanic } } : {}),
    },
    include: userInclude,
  });
  return { ...(await present(user)), tempPassword };
}

export async function update(id, { fullName, login, roleId, specialization, ratePerHour }, actorId) {
  const user = await getById(id);
  if (user.role.name === ROLES.DB_ADMIN) {
    throw new HttpError(403, 'Учётную запись администратора БД нельзя изменить через интерфейс');
  }
  if (user.id === actorId && roleId !== user.roleId) {
    throw new HttpError(400, 'Нельзя сменить свою роль');
  }

  const role = await getRole(roleId);
  const mechanic = mechanicData(role, specialization, ratePerHour);
  const wasMechanic = Boolean(user.mechanic);
  const willBeMechanic = roleAccess(role) === ROLES.MECHANIC;

  if (login !== user.login) {
    const taken = await prisma.user.findUnique({ where: { login } });
    if (taken) {
      throw new HttpError(409, 'Логин уже занят');
    }
  }

  if (wasMechanic && !willBeMechanic) {
    const orders = await prisma.workOrder.count({ where: { mechanicId: user.mechanic.id } });
    if (orders) {
      throw new HttpError(409, 'Нельзя сменить роль: у механика есть заказ-наряды');
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (wasMechanic && !willBeMechanic) {
      await tx.mechanic.delete({ where: { userId: id } });
    }
    if (!wasMechanic && willBeMechanic) {
      await tx.mechanic.create({ data: { userId: id, ...mechanic } });
    }
    if (wasMechanic && willBeMechanic) {
      await tx.mechanic.update({ where: { userId: id }, data: mechanic });
    }
    return tx.user.update({
      where: { id },
      data: { fullName, login, roleId: role.id },
      include: userInclude,
    });
  });

  return present(updated);
}

export async function remove(id, actorId) {
  const user = await getById(id);
  if (user.id === actorId) {
    throw new HttpError(400, 'Нельзя удалить свою учётную запись');
  }
  if (user.role.name === ROLES.DB_ADMIN) {
    throw new HttpError(403, 'Учётную запись администратора БД нельзя удалить');
  }
  if (user.mechanic) {
    const orders = await prisma.workOrder.count({ where: { mechanicId: user.mechanic.id } });
    if (orders) {
      throw new HttpError(409, 'Нельзя удалить: у механика есть заказ-наряды');
    }
  }

  await prisma.$transaction(async (tx) => {
    if (user.mechanic) {
      await tx.mechanic.delete({ where: { userId: id } });
    }
    await tx.user.delete({ where: { id } });
  });
}

function assertCanBan(user, actorId) {
  if (user.id === actorId) {
    throw new HttpError(400, 'Нельзя менять блокировку своей учётной записи');
  }
  if (user.role.name === ROLES.DB_ADMIN) {
    throw new HttpError(403, 'Учётную запись администратора БД нельзя блокировать');
  }
}

export async function ban(id, reason, actorId) {
  const user = await getById(id);
  assertCanBan(user, actorId);
  if (user.bannedAt) {
    throw new HttpError(409, 'Сотрудник уже заблокирован');
  }
  const updated = await prisma.user.update({
    where: { id },
    data: { bannedAt: new Date(), banReason: reason },
    include: userInclude,
  });
  return present(updated);
}

export async function unban(id, actorId) {
  const user = await getById(id);
  assertCanBan(user, actorId);
  if (!user.bannedAt) {
    throw new HttpError(409, 'Сотрудник не заблокирован');
  }
  const updated = await prisma.user.update({
    where: { id },
    data: { bannedAt: null, banReason: null },
    include: userInclude,
  });
  return present(updated);
}

export async function resetPassword(id) {
  const user = await getById(id);
  if (user.role.name === ROLES.DB_ADMIN) {
    throw new HttpError(403, 'Пароль администратора БД нельзя сбросить через интерфейс');
  }
  const tempPassword = generateTempPassword();
  await prisma.user.update({
    where: { id },
    data: { passwordHash: await hashPassword(tempPassword), mustChangePassword: true },
  });
  return { tempPassword };
}

import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { ACCOUNT_TYPES } from '../utils/roles.js';
import { CLIENT_PII, decryptFields } from '../utils/pii.js';
import { uploadCarImage } from './cloudinaryService.js';

const clientPreview = {
  id: true,
  fullName: true,
  phone: true,
};

function present(car) {
  if (!car?.client) return car;
  return { ...car, client: decryptFields(car.client, CLIENT_PII) };
}

function searchWhere(q) {
  if (!q) return {};
  const text = q.trim();
  return {
    OR: [
      { vin: { contains: text, mode: 'insensitive' } },
      { plateNumber: { contains: text, mode: 'insensitive' } },
      { makeModel: { contains: text, mode: 'insensitive' } },
    ],
  };
}

function actorFilter(actor, extra = {}) {
  if (actor.type === ACCOUNT_TYPES.CLIENT) {
    return { ...extra, clientId: actor.id };
  }
  return extra;
}

export function getAll(actor, { q, clientId } = {}) {
  const where = actorFilter(actor, {
    ...searchWhere(q),
    ...(clientId ? { clientId } : {}),
  });
  return prisma.car.findMany({
    where,
    include: { client: { select: clientPreview } },
    orderBy: { id: 'desc' },
  }).then((rows) => rows.map(present));
}

export async function getById(id, actor) {
  const car = await prisma.car.findUnique({
    where: { id },
    include: { client: { select: { ...clientPreview, email: true } } },
  });
  if (!car || (actor.type === ACCOUNT_TYPES.CLIENT && car.clientId !== actor.id)) {
    throw new HttpError(404, 'Автомобиль не найден');
  }
  return present(car);
}

export async function create(actor, { clientId, vin, plateNumber, makeModel, mileage }) {
  const ownerId = actor.type === ACCOUNT_TYPES.CLIENT ? actor.id : clientId;
  if (!ownerId) {
    throw new HttpError(400, 'Укажите клиента');
  }

  const owner = await prisma.client.findUnique({ where: { id: ownerId }, select: { id: true } });
  if (!owner) {
    throw new HttpError(400, 'Клиент не найден');
  }

  try {
    return present(
      await prisma.car.create({
        data: { clientId: ownerId, vin, plateNumber, makeModel, mileage: mileage ?? 0 },
        include: { client: { select: clientPreview } },
      }),
    );
  } catch (err) {
    if (err.code === 'P2002') {
      throw new HttpError(409, 'Автомобиль с таким VIN уже есть');
    }
    throw err;
  }
}

export async function update(id, actor, { plateNumber, makeModel, mileage }) {
  await getById(id, actor);
  return present(
    await prisma.car.update({
      where: { id },
      data: { plateNumber, makeModel, mileage },
      include: { client: { select: clientPreview } },
    }),
  );
}

export async function setPhoto(id, actor, file) {
  if (!file?.buffer) {
    throw new HttpError(400, 'Выберите файл изображения');
  }
  const car = await getById(id, actor);
  const photoUrl = await uploadCarImage(file.buffer, car.id, file.mimetype);
  return present(
    await prisma.car.update({
      where: { id: car.id },
      data: { photoUrl },
      include: { client: { select: clientPreview } },
    }),
  );
}

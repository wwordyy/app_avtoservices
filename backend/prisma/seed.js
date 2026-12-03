import bcrypt from 'bcrypt';
import { prisma } from '../src/prisma.js';
import { ROLES } from '../src/utils/roles.js';
import { logger } from '../src/utils/logger.js';
import { decryptPii } from '../src/utils/pii.js';

const SALT_ROUNDS = 10;

const STAFF = [
  { login: 'dbadmin', password: 'dbadmin123', fullName: 'Администратор БД', role: ROLES.DB_ADMIN },
  { login: 'admin', password: 'admin123', fullName: 'Администратор', role: ROLES.ADMIN },
  { login: 'master', password: 'master123', fullName: 'Мастер Приёмов', role: ROLES.MASTER },
  { login: 'mechanic', password: 'mechanic123', fullName: 'Механик Иванов', role: ROLES.MECHANIC, mechanic: { specialization: 'общий ремонт', ratePerHour: 800 } },
  { login: 'storekeeper', password: 'storekeeper123', fullName: 'Кладовщик Петров', role: ROLES.STOREKEEPER },
];

const DEMO_CLIENT = {
  fullName: 'Тестовый Клиент',
  phone: '+79001234567',
  email: 'client@avtopro.local',
  password: 'client123',
  car: {
    vin: 'XTA21723050123456',
    plateNumber: 'А123ВС777',
    makeModel: 'Kia Rio',
    mileage: 45000,
  },
};

async function seed() {
  await prisma.appSetting.upsert({
    where: { key: 'password_algo' },
    update: {},
    create: { key: 'password_algo', value: 'bcrypt' },
  });

  for (const name of Object.values(ROLES)) {
    await prisma.role.upsert({
      where: { name },
      update: { access: name },
      create: { name, access: name },
    });
  }

  for (const account of STAFF) {
    const existing = await prisma.user.findUnique({ where: { login: account.login } });
    if (existing) {
      logger.info('Seed: пользователь уже есть', { login: account.login });
      continue;
    }

    const role = await prisma.role.findUnique({ where: { name: account.role } });
    await prisma.user.create({
      data: {
        fullName: account.fullName,
        login: account.login,
        passwordHash: await bcrypt.hash(account.password, SALT_ROUNDS),
        roleId: role.id,
        ...(account.mechanic ? { mechanic: { create: account.mechanic } } : {}),
      },
    });

    logger.info('Seed: создан пользователь', { login: account.login, role: account.role });
    console.log(`Логин: ${account.login}`);
    console.log(`Пароль: ${account.password}`);
  }

  const clients = await prisma.client.findMany({ select: { id: true, phone: true, email: true } });
  const existingClient = clients.find((row) => {
    const phone = decryptPii(row.phone);
    const email = decryptPii(row.email);
    return phone === DEMO_CLIENT.phone || email === DEMO_CLIENT.email;
  });
  const client = existingClient
    ?? await prisma.client.create({
      data: {
        fullName: DEMO_CLIENT.fullName,
        phone: DEMO_CLIENT.phone,
        email: DEMO_CLIENT.email,
        passwordHash: await bcrypt.hash(DEMO_CLIENT.password, SALT_ROUNDS),
        pdConsentAt: new Date(),
      },
    });

  if (existingClient) {
    await prisma.client.update({
      where: { id: existingClient.id },
      data: {
        fullName: DEMO_CLIENT.fullName,
        passwordHash: await bcrypt.hash(DEMO_CLIENT.password, SALT_ROUNDS),
        mustChangePassword: false,
      },
    });
    logger.info('Seed: пароль тестового клиента обновлён', { phone: DEMO_CLIENT.phone });
  } else {
    logger.info('Seed: создан клиент', { phone: DEMO_CLIENT.phone });
  }
  console.log(`Клиент: ${DEMO_CLIENT.phone} / ${DEMO_CLIENT.email}`);
  console.log(`Пароль: ${DEMO_CLIENT.password}`);

  const existingCar = await prisma.car.findUnique({ where: { vin: DEMO_CLIENT.car.vin } });
  const car = existingCar ?? await prisma.car.create({
    data: { clientId: client.id, ...DEMO_CLIENT.car },
  });
  if (!existingCar) {
    logger.info('Seed: добавлен автомобиль клиента', { vin: DEMO_CLIENT.car.vin });
  }

  await ensureDemoCatalog(car.id);
}

async function ensureDemoCatalog(carId) {
  const category = await prisma.serviceCategory.upsert({
    where: { name: 'Техническое обслуживание' },
    update: {},
    create: { name: 'Техническое обслуживание' },
  });

  const service = await prisma.service.findFirst({
    where: { name: 'Замена масла', categoryId: category.id },
  }) ?? await prisma.service.create({
    data: {
      name: 'Замена масла',
      normHours: '0.50',
      price: '2500.00',
      categoryId: category.id,
    },
  });

  const bay = await prisma.serviceBay.upsert({
    where: { name: 'Пост 1' },
    update: {},
    create: { name: 'Пост 1', status: 'свободен' },
  });

  const part = await prisma.part.upsert({
    where: { article: 'OIL-5W30' },
    update: {},
    create: {
      article: 'OIL-5W30',
      name: 'Масло 5W-30',
      unit: 'л',
      stockQty: 20,
      minStock: 4,
      price: '890.00',
    },
  });

  const supplier = await prisma.supplier.findFirst({ where: { name: 'АвтоДеталь' } })
    ?? await prisma.supplier.create({
      data: { name: 'АвтоДеталь', contactName: 'Сергей', phone: '+79007654321' },
    });

  const hasPurchase = await prisma.purchaseOrder.findFirst({
    where: { partId: part.id, supplierId: supplier.id },
  });
  if (!hasPurchase) {
    await prisma.purchaseOrder.create({
      data: { supplierId: supplier.id, partId: part.id, quantity: 10, status: 'заказан' },
    });
  }

  const hasOrder = await prisma.workOrder.findFirst({ where: { carId } });
  if (!hasOrder) {
    const mechanic = await prisma.mechanic.findFirst();
    await prisma.workOrder.create({
      data: {
        carId,
        mechanicId: mechanic?.id,
        bayId: bay.id,
        status: 'записан',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        complaint: 'Демо: замена масла',
        totalAmount: '2500.00',
        items: {
          create: [{ serviceId: service.id, quantity: 1, price: '2500.00' }],
        },
      },
    });
    logger.info('Seed: создан демо-заказ');
  }
}

try {
  await seed();
} finally {
  await prisma.$disconnect();
}

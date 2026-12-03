import { body } from 'express-validator';

export const createWorkOrderRules = [
  body('carId')
    .isInt({ min: 1 }).withMessage('Укажите автомобиль')
    .toInt(),

  body('scheduledAt')
    .isISO8601().withMessage('Укажите дату и время визита')
    .toDate(),

  body('complaint')
    .isString().withMessage('Опишите жалобы')
    .trim()
    .isLength({ min: 2, max: 2000 }).withMessage('Жалобы — от 2 до 2000 символов'),
];

export const acceptWorkOrderRules = [
  body('mechanicId')
    .isInt({ min: 1 }).withMessage('Укажите механика')
    .toInt(),

  body('bayId')
    .isInt({ min: 1 }).withMessage('Укажите пост')
    .toInt(),
];

export const rescheduleWorkOrderRules = [
  body('scheduledAt')
    .isISO8601().withMessage('Укажите дату и время визита')
    .toDate(),
];

export const decideWorkOrderRules = [
  body('approved')
    .exists().withMessage('Укажите решение по смете')
    .custom((value) => value === true || value === false)
    .withMessage('Укажите решение по смете'),
];

export const payWorkOrderRules = [
  body('method')
    .isIn(['наличные', 'карта']).withMessage('Способ оплаты — наличные или карта'),
];

export const addWorkOrderItemRules = [
  body('serviceId')
    .optional({ values: 'falsy' })
    .isInt({ min: 1 }).withMessage('Укажите услугу')
    .toInt(),

  body('partId')
    .optional({ values: 'falsy' })
    .isInt({ min: 1 }).withMessage('Укажите запчасть')
    .toInt(),

  body('quantity')
    .isInt({ min: 1, max: 99 }).withMessage('Количество — от 1 до 99')
    .toInt(),

  body()
    .custom((_, { req }) => {
      const hasService = Number.isInteger(req.body.serviceId);
      const hasPart = Number.isInteger(req.body.partId);
      if (hasService === hasPart) {
        throw new Error('Укажите услугу или запчасть');
      }
      return true;
    }),
];

import { body } from 'express-validator';

export const carRules = [
  body('vin')
    .isString().withMessage('VIN обязателен')
    .bail()
    .trim()
    .customSanitizer((value) => value.toUpperCase())
    .isLength({ min: 17, max: 17 }).withMessage('VIN должен состоять из 17 символов'),

  body('plateNumber')
    .isString().withMessage('Госномер обязателен')
    .trim()
    .isLength({ min: 1, max: 15 }).withMessage('Госномер не длиннее 15 символов'),

  body('makeModel')
    .isString().withMessage('Марка и модель обязательны')
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Марка и модель от 2 до 100 символов'),

  body('mileage')
    .optional({ values: 'falsy' })
    .isInt({ min: 0 }).withMessage('Пробег не может быть отрицательным')
    .toInt(),
];

export const carCreateRules = [
  ...carRules,
  body('clientId')
    .optional({ values: 'falsy' })
    .isInt({ min: 1 }).withMessage('Укажите клиента')
    .toInt(),
];

export const carUpdateRules = [
  body('plateNumber')
    .isString().withMessage('Госномер обязателен')
    .trim()
    .isLength({ min: 1, max: 15 }).withMessage('Госномер не длиннее 15 символов'),

  body('makeModel')
    .isString().withMessage('Марка и модель обязательны')
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Марка и модель от 2 до 100 символов'),

  body('mileage')
    .isInt({ min: 0 }).withMessage('Пробег не может быть отрицательным')
    .toInt(),
];

import { body } from 'express-validator';

export const userBodyRules = [
  body('fullName')
    .isString().withMessage('ФИО обязательно')
    .trim()
    .isLength({ min: 2, max: 150 }).withMessage('ФИО должно быть от 2 до 150 символов'),

  body('login')
    .isString().withMessage('Логин обязателен')
    .bail()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('Логин должен быть от 2 до 50 символов')
    .matches(/^[a-zA-Z0-9._-]+$/).withMessage('Логин: латиница, цифры, точка, дефис или подчёркивание'),

  body('roleId')
    .isInt({ min: 1 }).withMessage('Выберите роль')
    .toInt(),

  body('specialization')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 100 }).withMessage('Специализация не длиннее 100 символов'),

  body('ratePerHour')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0 }).withMessage('Ставка не может быть отрицательной')
    .toFloat(),
];

export const banUserRules = [
  body('reason')
    .isString().withMessage('Укажите причину блокировки')
    .trim()
    .isLength({ min: 2, max: 500 }).withMessage('Причина — от 2 до 500 символов'),
];

export const userCreateRules = [
  ...userBodyRules,
  body('personalDataConsent')
    .custom((value) => value === true || value === 'true')
    .withMessage('Нужно согласие сотрудника на обработку персональных данных'),
];

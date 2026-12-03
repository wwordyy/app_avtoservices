import { body } from 'express-validator';

export const supplierRules = [
  body('name')
    .isString().withMessage('Название обязательно')
    .trim()
    .isLength({ min: 2, max: 150 }).withMessage('Название — от 2 до 150 символов'),

  body('contactName')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 150 }).withMessage('Контакт — до 150 символов'),

  body('phone')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 16 }).withMessage('Телефон — до 16 символов'),
];

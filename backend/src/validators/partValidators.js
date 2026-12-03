import { body } from 'express-validator';

export const partRules = [
  body('article')
    .isString().withMessage('Артикул обязателен')
    .trim()
    .isLength({ min: 1, max: 50 }).withMessage('Артикул — до 50 символов'),

  body('name')
    .isString().withMessage('Название обязательно')
    .trim()
    .isLength({ min: 2, max: 150 }).withMessage('Название — от 2 до 150 символов'),

  body('unit')
    .isString().withMessage('Единица измерения обязательна')
    .trim()
    .isLength({ min: 1, max: 20 }).withMessage('Единица измерения — до 20 символов'),

  body('stockQty')
    .isInt({ min: 0 }).withMessage('Остаток — целое число от 0')
    .toInt(),

  body('minStock')
    .isInt({ min: 0 }).withMessage('Минимум — целое число от 0')
    .toInt(),

  body('price')
    .isFloat({ min: 0 }).withMessage('Цена не может быть отрицательной')
    .toFloat(),
];

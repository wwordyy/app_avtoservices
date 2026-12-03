import { body } from 'express-validator';

export const serviceRules = [
  body('name')
    .isString().withMessage('Название обязательно')
    .trim()
    .isLength({ min: 2, max: 150 }).withMessage('Название должно быть от 2 до 150 символов'),

  body('normHours')
    .isFloat({ gt: 0, max: 99.99 }).withMessage('Нормо-часы должны быть больше 0 и не больше 99.99')
    .toFloat(),

  body('price')
    .isFloat({ min: 0 }).withMessage('Цена не может быть отрицательной')
    .toFloat(),

  body('categoryId')
    .isInt({ min: 1 }).withMessage('Укажите категорию')
    .toInt(),
];

import { body } from 'express-validator';

export const bayRules = [
  body('name')
    .isString().withMessage('Название обязательно')
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('Название должно быть от 2 до 50 символов'),
];

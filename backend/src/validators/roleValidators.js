import { body } from 'express-validator';
import { ASSIGNABLE_ACCESS } from '../utils/roles.js';

export const roleBodyRules = [
  body('name')
    .isString().withMessage('Название роли обязательно')
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('Название роли от 2 до 50 символов'),

  body('access')
    .isString().withMessage('Выберите, чьи права копировать')
    .isIn(ASSIGNABLE_ACCESS).withMessage('Выберите права одной из рабочих ролей'),
];

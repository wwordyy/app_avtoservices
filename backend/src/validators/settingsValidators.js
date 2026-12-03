import { body } from 'express-validator';
import { PASSWORD_ALGOS } from '../services/settingsService.js';

export const settingsBodyRules = [
  body('passwordAlgo')
    .isString().withMessage('Выберите способ хеширования пароля')
    .isIn(PASSWORD_ALGOS).withMessage('Выберите bcrypt или scrypt'),
];

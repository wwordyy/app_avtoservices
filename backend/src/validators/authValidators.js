import { body } from 'express-validator';

const normalizePhone = (value) => value.replace(/[\s()-]/g, '');

export const registerRules = [
  body('fullName')
    .isString().withMessage('ФИО обязательно')
    .trim()
    .isLength({ min: 2, max: 150 }).withMessage('ФИО должно быть от 2 до 150 символов'),

  body('phone')
    .isString().withMessage('Телефон обязателен')
    .bail()
    .customSanitizer(normalizePhone)
    .matches(/^\+\d{10,15}$/).withMessage('Телефон в формате +79991234567'),

  body('email')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .toLowerCase()
    .isEmail().withMessage('Некорректный email')
    .isLength({ max: 100 }).withMessage('Email не длиннее 100 символов'),


    body('password')
    .isString().withMessage('Пароль обязателен')
    .isLength({ min: 8, max: 72 }).withMessage('Пароль должен быть от 8 до 72 символов'),

  body('personalDataConsent')
    .custom((value) => value === true || value === 'true')
    .withMessage('Нужно согласие на обработку персональных данных'),
];

export const clientLoginRules = [
  body('login')
    .isString().withMessage('Укажите телефон или email')
    .bail()
    .trim()
    .customSanitizer((value) => (value.includes('@') ? value.toLowerCase() : normalizePhone(value)))
    .isLength({ min: 1, max: 100 }).withMessage('Укажите телефон или email'),

  body('password')
    .isString().withMessage('Пароль обязателен')
    .isLength({ min: 1, max: 72 }).withMessage('Пароль обязателен'),
];

export const forgotPasswordRules = [
  body('login')
    .isString().withMessage('Укажите телефон или email')
    .bail()
    .trim()
    .customSanitizer((value) => (value.includes('@') ? value.toLowerCase() : normalizePhone(value)))
    .isLength({ min: 1, max: 100 }).withMessage('Укажите телефон или email'),
];

export const changePasswordRules = [
  body('currentPassword')
    .isString().withMessage('Текущий пароль обязателен')
    .isLength({ min: 1, max: 72 }).withMessage('Текущий пароль обязателен'),

  body('newPassword')
    .isString().withMessage('Новый пароль обязателен')
    .isLength({ min: 8, max: 72 }).withMessage('Новый пароль должен быть от 8 до 72 символов'),

  body('newPasswordConfirm')
    .isString().withMessage('Подтвердите новый пароль')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Пароли не совпадают'),
];

export const themeRules = [
  body('theme')
    .isIn(['light', 'dark'])
    .withMessage('Тема: light или dark'),
];

export const staffLoginRules = [
  body('login')
    .isString().withMessage('Логин обязателен')
    .trim()
    .isLength({ min: 1, max: 50 }).withMessage('Логин обязателен'),

  body('password')
    .isString().withMessage('Пароль обязателен')
    .isLength({ min: 1, max: 72 }).withMessage('Пароль обязателен'),
];

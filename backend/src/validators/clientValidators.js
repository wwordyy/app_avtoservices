import { body } from 'express-validator';

const normalizePhone = (value) => value.replace(/[\s()-]/g, '');

const fullNameRule = body('fullName')
  .isString().withMessage('ФИО обязательно')
  .trim()
  .isLength({ min: 2, max: 150 }).withMessage('ФИО должно быть от 2 до 150 символов');

const phoneRule = body('phone')
  .isString().withMessage('Телефон обязателен')
  .bail()
  .customSanitizer(normalizePhone)
  .matches(/^\+\d{10,15}$/).withMessage('Телефон в формате +79991234567');

const emailRule = body('email')
  .optional({ values: 'falsy' })
  .isString()
  .trim()
  .toLowerCase()
  .isEmail().withMessage('Некорректный email')
  .isLength({ max: 100 }).withMessage('Email не длиннее 100 символов');

const consentRule = body('personalDataConsent')
  .custom((value) => value === true || value === 'true')
  .withMessage('Нужно согласие клиента на обработку персональных данных');

export const clientBodyRules = [fullNameRule, phoneRule, emailRule];
export const clientCreateRules = [...clientBodyRules, consentRule];

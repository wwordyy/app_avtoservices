import { body } from 'express-validator';

export const purchaseRules = [
  body('supplierId')
    .isInt({ min: 1 }).withMessage('Укажите поставщика')
    .toInt(),

  body('partId')
    .isInt({ min: 1 }).withMessage('Укажите запчасть')
    .toInt(),

  body('quantity')
    .isInt({ min: 1, max: 9999 }).withMessage('Количество — от 1 до 9999')
    .toInt(),
];

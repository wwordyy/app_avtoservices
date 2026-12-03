import { body } from 'express-validator';

export const backupCreateRules = [
  body('kind').isIn(['full', 'incremental']).withMessage('Тип копии: full или incremental'),
  body('comment').optional({ values: 'falsy' }).isString().trim().isLength({ max: 255 }).withMessage('Комментарий не длиннее 255 символов'),
];

export const backupSettingsRules = [
  body('keepDays').isInt({ min: 1, max: 3650 }).withMessage('Срок хранения — от 1 до 3650 дней').toInt(),
];

export const restoreRules = [
  body('mode').isIn(['full', 'object']).withMessage('Режим: вся база или один объект'),
  body('backupId').isInt({ min: 1 }).withMessage('Выберите копию').toInt(),
  body('reason').isString().trim().isLength({ min: 3, max: 255 }).withMessage('Укажите причину восстановления'),
  body('entity')
    .if(body('mode').equals('object'))
    .isIn(['work_order', 'client', 'user'])
    .withMessage('Объект: заказ-наряд, клиент или сотрудник'),
  body('entityId').if(body('mode').equals('object')).isInt({ min: 1 }).withMessage('Укажите номер объекта').toInt(),
];

export const archiveSettingsRules = [
  body('orderDays').isInt({ min: 1, max: 3650 }).withMessage('Срок нарядов — от 1 до 3650 дней').toInt(),
  body('auditDays').isInt({ min: 1, max: 3650 }).withMessage('Срок аудита — от 1 до 3650 дней').toInt(),
];

export const archiveRunRules = [
  body('format').optional().isIn(['json', 'csv']).withMessage('Формат: json или csv'),
];

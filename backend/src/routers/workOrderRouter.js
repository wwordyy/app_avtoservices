import { Router } from 'express';
import * as workOrderController from '../controllers/workOrderController.js';
import {
  acceptWorkOrderRules,
  addWorkOrderItemRules,
  createWorkOrderRules,
  decideWorkOrderRules,
  payWorkOrderRules,
  rescheduleWorkOrderRules,
} from '../validators/workOrderValidators.js';
import { validate } from '../middleware/validateMiddleware.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireClient, requireRole, requireStaffOrClient } from '../middleware/roleMiddleware.js';
import { ROLES } from '../utils/roles.js';

const router = Router();

router.use(authMiddleware);

router.get('/', requireStaffOrClient(ROLES.ADMIN, ROLES.MASTER, ROLES.MECHANIC), workOrderController.getAll);
router.get('/overdue', requireRole(ROLES.MASTER), workOrderController.getOverdue);
router.get('/to-start', requireRole(ROLES.MECHANIC), workOrderController.getToStart);
router.get('/notices', requireClient, workOrderController.getClientNotices);
router.get('/accept-options', requireRole(ROLES.MASTER), workOrderController.getAcceptOptions);
router.get('/unpaid', requireRole(ROLES.ADMIN), workOrderController.getUnpaid);
router.get('/:id/act', requireStaffOrClient(ROLES.ADMIN, ROLES.MASTER, ROLES.MECHANIC), workOrderController.downloadAct);
router.get('/:id/receipt', requireStaffOrClient(ROLES.ADMIN, ROLES.MASTER, ROLES.MECHANIC), workOrderController.downloadReceipt);
router.get('/:id', requireStaffOrClient(ROLES.ADMIN, ROLES.MASTER, ROLES.MECHANIC), workOrderController.getById);
router.post('/', requireStaffOrClient(ROLES.MASTER), createWorkOrderRules, validate, workOrderController.create);
router.post(
  '/:id/accept',
  requireRole(ROLES.MASTER),
  acceptWorkOrderRules,
  validate,
  workOrderController.accept,
);
router.post('/:id/cancel', requireRole(ROLES.MASTER), workOrderController.cancel);
router.post(
  '/:id/reschedule',
  requireRole(ROLES.MASTER),
  rescheduleWorkOrderRules,
  validate,
  workOrderController.reschedule,
);
router.post(
  '/:id/items',
  requireRole(ROLES.MASTER, ROLES.MECHANIC),
  addWorkOrderItemRules,
  validate,
  workOrderController.addItem,
);
router.delete('/:id/items/:itemId', requireRole(ROLES.MASTER, ROLES.MECHANIC), workOrderController.removeItem);
router.post('/:id/send-approval', requireRole(ROLES.MASTER, ROLES.MECHANIC), workOrderController.sendApproval);
router.post('/:id/ready', requireRole(ROLES.MECHANIC), workOrderController.markReady);
router.post(
  '/:id/pay',
  requireRole(ROLES.ADMIN),
  payWorkOrderRules,
  validate,
  workOrderController.pay,
);
router.post('/:id/close', requireRole(ROLES.ADMIN), workOrderController.close);
router.post(
  '/:id/decide',
  requireClient,
  decideWorkOrderRules,
  validate,
  workOrderController.decide,
);

export default router;

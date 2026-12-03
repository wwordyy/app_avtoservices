import * as automationService from '../../services/automationService.js';

export async function getAlerts(req, res) {
  res.json(await automationService.getAlerts({ userId: req.user.id }));
}

export async function dismiss(req, res) {
  await automationService.dismissAlert(req.body.id);
  res.status(204).end();
}

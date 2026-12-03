import * as settingsService from '../../services/settingsService.js';
import { writeAudit } from '../../services/auditService.js';

export async function getAll(req, res) {
  res.json(await settingsService.getSettings());
}

export async function update(req, res) {
  const oldValue = await settingsService.getSettings();
  const settings = await settingsService.updateSettings({
    passwordAlgo: req.body.passwordAlgo,
  });
  await writeAudit({
    req,
    action: 'update',
    entity: 'setting',
    oldValue,
    newValue: settings,
  });
  res.json(settings);
}

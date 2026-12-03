import * as restoreService from '../../services/restoreService.js';
import * as backupService from '../../services/backupService.js';
import { writeAudit } from '../../services/auditService.js';

export async function options(req, res) {
  res.json({ items: await backupService.listBackups(['full', 'incremental']) });
}

export async function run(req, res) {
  const { mode, backupId, reason, entity, entityId } = req.body;
  const userId = req.user.id;
  let result;
  if (mode === 'object') {
    result = await restoreService.restoreObject({ backupId, reason, entity, entityId, userId });
  } else if (mode === 'full') {
    result = await restoreService.restoreFull({ backupId, reason, userId });
  } else {
    return res.status(400).json({ message: 'Режим: вся база или один объект' });
  }
  await writeAudit({
    req,
    action: 'restore',
    entity: 'backup',
    entityId: backupId,
    newValue: { mode, reason: reason || null, entity: entity || null, entityId: entityId || null },
  });
  res.json(result);
}

import * as backupService from '../../services/backupService.js';
import { writeAudit } from '../../services/auditService.js';
import { parseId } from '../../utils/parseId.js';

export async function getAll(req, res) {
  const keepDays = await backupService.getKeepDays();
  const removed = await backupService.purgeExpiredBackups(keepDays);
  const items = await backupService.listBackups(['full', 'incremental']);
  res.json({
    items,
    keepDays,
    removed,
    schedule: { full: 'раз в неделю', incremental: 'каждый день' },
  });
}

export async function updateSettings(req, res) {
  const keepDays = await backupService.setKeepDays(req.body.keepDays);
  const removed = await backupService.purgeExpiredBackups(keepDays);
  await writeAudit({ req, action: 'update', entity: 'backup', newValue: { keepDays, removed } });
  res.json({ keepDays, removed });
}

export async function create(req, res) {
  const item = await backupService.createBackup({
    kind: req.body.kind,
    comment: req.body.comment,
    userId: req.user.id,
  });
  await writeAudit({
    req,
    action: 'create',
    entity: 'backup',
    entityId: item.id,
    newValue: { kind: item.kind, fileName: item.fileName },
  });
  res.status(201).json(item);
}

export async function download(req, res) {
  const file = await backupService.getBackupFile(parseId(req.params.id));
  await writeAudit({ req, action: 'export', entity: 'backup', entityId: parseId(req.params.id) });
  res.json(file);
}

import * as archiveService from '../../services/archiveService.js';
import { writeAudit } from '../../services/auditService.js';
import { parseId } from '../../utils/parseId.js';

export async function getAll(req, res) {
  const [preview, items] = await Promise.all([archiveService.previewArchive(), archiveService.listArchives()]);
  res.json({ preview, items });
}

export async function updateSettings(req, res) {
  const settings = await archiveService.setArchiveSettings(req.body);
  await writeAudit({ req, action: 'update', entity: 'archive', newValue: settings });
  res.json(settings);
}

export async function run(req, res) {
  const item = await archiveService.runArchive({ format: req.body.format, userId: req.user.id });
  await writeAudit({
    req,
    action: 'archive',
    entity: 'archive',
    entityId: item.id,
    newValue: { fileName: item.fileName, comment: item.comment },
  });
  res.status(201).json(item);
}

export async function download(req, res) {
  const id = parseId(req.params.id);
  const file = await archiveService.getArchiveFile(id);
  await writeAudit({
    req,
    action: 'export',
    entity: 'archive',
    entityId: id,
    newValue: { fileName: file.fileName },
  });
  res.json(file);
}

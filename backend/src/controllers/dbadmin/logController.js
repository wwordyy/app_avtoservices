import * as logService from '../../services/logService.js';
import { writeAudit } from '../../services/auditService.js';

export async function getAll(req, res) {
  const filters = logService.parseLogFilters(req.query);
  res.json(await logService.listLogs(filters));
}

export async function exportCsv(req, res) {
  const filters = logService.parseLogFilters(req.query);
  const rows = await logService.listLogs(filters);
  await writeAudit({
    req,
    action: 'export',
    entity: 'log',
    newValue: {
      level: filters.level,
      from: req.query.from || null,
      to: req.query.to || null,
      count: rows.length,
    },
  });
  res.json({
    fileName: logService.csvFileName(),
    csv: logService.toCsv(rows),
  });
}

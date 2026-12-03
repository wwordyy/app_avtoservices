import * as bayService from '../../services/bayService.js';
import { writeAudit } from '../../services/auditService.js';
import { parseId } from '../../utils/parseId.js';

export async function getAll(req, res) {
  res.json(await bayService.getAll());
}

export async function getById(req, res) {
  res.json(await bayService.getById(parseId(req.params.id)));
}

export async function create(req, res) {
  const item = await bayService.create(req.body);
  await writeAudit({
    req,
    action: 'create',
    entity: 'bay',
    entityId: item.id,
    newValue: { name: item.name, status: item.status },
  });
  res.status(201).json(item);
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  const oldValue = await bayService.getById(id);
  const item = await bayService.update(id, req.body);
  await writeAudit({
    req,
    action: 'update',
    entity: 'bay',
    entityId: id,
    oldValue: { name: oldValue.name },
    newValue: { name: item.name },
  });
  res.json(item);
}

export async function remove(req, res) {
  const id = parseId(req.params.id);
  const item = await bayService.remove(id);
  await writeAudit({
    req,
    action: 'delete',
    entity: 'bay',
    entityId: id,
    oldValue: { name: item.name, status: item.status },
  });
  res.status(204).end();
}

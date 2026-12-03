import * as categoryService from '../../services/categoryService.js';
import { writeAudit } from '../../services/auditService.js';
import { parseId } from '../../utils/parseId.js';

export async function getAll(req, res) {
  res.json(await categoryService.getAll());
}

export async function getById(req, res) {
  res.json(await categoryService.getById(parseId(req.params.id)));
}

export async function create(req, res) {
  const item = await categoryService.create(req.body);
  await writeAudit({
    req,
    action: 'create',
    entity: 'category',
    entityId: item.id,
    newValue: { name: item.name },
  });
  res.status(201).json(item);
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  const oldValue = await categoryService.getById(id);
  const item = await categoryService.update(id, req.body);
  await writeAudit({
    req,
    action: 'update',
    entity: 'category',
    entityId: id,
    oldValue: { name: oldValue.name },
    newValue: { name: item.name },
  });
  res.json(item);
}

export async function remove(req, res) {
  const id = parseId(req.params.id);
  const item = await categoryService.remove(id);
  await writeAudit({
    req,
    action: 'delete',
    entity: 'category',
    entityId: id,
    oldValue: { name: item.name },
  });
  res.status(204).end();
}

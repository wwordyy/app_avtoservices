import * as serviceService from '../../services/serviceService.js';
import { writeAudit } from '../../services/auditService.js';
import { parseId } from '../../utils/parseId.js';

function snapshot(item) {
  return {
    name: item.name,
    normHours: item.normHours,
    price: item.price,
    categoryId: item.categoryId,
  };
}

export async function getAll(req, res) {
  res.json(await serviceService.getAll());
}

export async function getById(req, res) {
  res.json(await serviceService.getById(parseId(req.params.id)));
}

export async function create(req, res) {
  const item = await serviceService.create(req.body);
  await writeAudit({
    req,
    action: 'create',
    entity: 'service',
    entityId: item.id,
    newValue: snapshot(item),
  });
  res.status(201).json(item);
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  const oldValue = await serviceService.getById(id);
  const item = await serviceService.update(id, req.body);
  await writeAudit({
    req,
    action: 'update',
    entity: 'service',
    entityId: id,
    oldValue: snapshot(oldValue),
    newValue: snapshot(item),
  });
  res.json(item);
}

export async function remove(req, res) {
  const id = parseId(req.params.id);
  const item = await serviceService.remove(id);
  await writeAudit({
    req,
    action: 'delete',
    entity: 'service',
    entityId: id,
    oldValue: snapshot(item),
  });
  res.status(204).end();
}

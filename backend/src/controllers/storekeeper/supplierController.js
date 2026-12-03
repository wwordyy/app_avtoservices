import * as supplierService from '../../services/supplierService.js';
import { writeAudit } from '../../services/auditService.js';
import { parseId } from '../../utils/parseId.js';

function snapshot(item) {
  return { name: item.name, contactName: item.contactName, phone: item.phone };
}

export async function getAll(req, res) {
  res.json(await supplierService.getAll());
}

export async function create(req, res) {
  const item = await supplierService.create(req.body);
  await writeAudit({ req, action: 'create', entity: 'supplier', entityId: item.id, newValue: snapshot(item) });
  res.status(201).json(item);
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await supplierService.getById(id));
  const item = await supplierService.update(id, req.body);
  await writeAudit({
    req,
    action: 'update',
    entity: 'supplier',
    entityId: id,
    oldValue,
    newValue: snapshot(item),
  });
  res.json(item);
}

export async function remove(req, res) {
  const id = parseId(req.params.id);
  const item = await supplierService.remove(id);
  await writeAudit({ req, action: 'delete', entity: 'supplier', entityId: id, oldValue: snapshot(item) });
  res.status(204).end();
}

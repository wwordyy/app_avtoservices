import * as partService from '../../services/partService.js';
import { writeAudit } from '../../services/auditService.js';
import { parseId } from '../../utils/parseId.js';

function snapshot(part) {
  return {
    article: part.article,
    name: part.name,
    unit: part.unit,
    stockQty: part.stockQty,
    minStock: part.minStock,
    price: part.price,
  };
}

export async function getAll(req, res) {
  res.json(await partService.getAll());
}

export async function getShortage(req, res) {
  res.json(await partService.getShortage());
}

export async function getById(req, res) {
  res.json(await partService.getById(parseId(req.params.id)));
}

export async function create(req, res) {
  const item = await partService.create(req.body);
  await writeAudit({ req, action: 'create', entity: 'part', entityId: item.id, newValue: snapshot(item) });
  res.status(201).json(item);
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await partService.getById(id));
  const item = await partService.update(id, req.body);
  await writeAudit({
    req,
    action: 'update',
    entity: 'part',
    entityId: id,
    oldValue,
    newValue: snapshot(item),
  });
  res.json(item);
}

export async function remove(req, res) {
  const id = parseId(req.params.id);
  const item = await partService.remove(id);
  await writeAudit({ req, action: 'delete', entity: 'part', entityId: id, oldValue: snapshot(item) });
  res.status(204).end();
}

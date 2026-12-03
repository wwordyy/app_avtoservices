import * as purchaseService from '../../services/purchaseService.js';
import { writeAudit } from '../../services/auditService.js';
import { parseId } from '../../utils/parseId.js';

function snapshot(order) {
  return {
    supplierId: order.supplierId,
    partId: order.partId,
    quantity: order.quantity,
    receivedQty: order.receivedQty,
    status: order.status,
  };
}

export async function getAll(req, res) {
  res.json(await purchaseService.getAll());
}

export async function create(req, res) {
  const item = await purchaseService.create(req.body);
  await writeAudit({ req, action: 'create', entity: 'purchase_order', entityId: item.id, newValue: snapshot(item) });
  res.status(201).json(item);
}

export async function receive(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await purchaseService.getById(id));
  const item = await purchaseService.receive(id);
  await writeAudit({
    req,
    action: 'update',
    entity: 'purchase_order',
    entityId: id,
    oldValue,
    newValue: snapshot(item),
  });
  res.json(item);
}

export async function cancel(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await purchaseService.getById(id));
  const item = await purchaseService.cancel(id);
  await writeAudit({
    req,
    action: 'update',
    entity: 'purchase_order',
    entityId: id,
    oldValue,
    newValue: snapshot(item),
  });
  res.json(item);
}

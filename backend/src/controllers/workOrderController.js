import * as workOrderService from '../services/workOrderService.js';
import { writeAudit } from '../services/auditService.js';
import { parseId } from '../utils/parseId.js';

function snapshot(order) {
  return {
    carId: order.carId,
    mechanicId: order.mechanicId,
    bayId: order.bayId,
    status: order.status,
    scheduledAt: order.scheduledAt,
    complaint: order.complaint,
    totalAmount: order.totalAmount,
    approvalStatus: order.approvalStatus,
  };
}

export async function getAll(req, res) {
  res.json(
    await workOrderService.getAll(req.user, {
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      open: req.query.open === '1',
    }),
  );
}

export async function getById(req, res) {
  res.json(await workOrderService.getById(parseId(req.params.id), req.user));
}

export async function create(req, res) {
  const order = await workOrderService.create(req.user, req.body);
  await writeAudit({
    req,
    action: 'create',
    entity: 'work_order',
    entityId: order.id,
    newValue: snapshot(order),
  });
  res.status(201).json(order);
}

export async function getOverdue(req, res) {
  res.json(await workOrderService.getOverdue(req.user));
}

export async function getToStart(req, res) {
  res.json(await workOrderService.getToStart(req.user));
}

export async function getClientNotices(req, res) {
  res.json(await workOrderService.getClientNotices(req.user));
}

export async function getAcceptOptions(req, res) {
  res.json(await workOrderService.getAcceptOptions());
}

export async function accept(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await workOrderService.getById(id, req.user));
  const order = await workOrderService.accept(id, req.user, req.body);
  await writeAudit({
    req,
    action: 'update',
    entity: 'work_order',
    entityId: id,
    oldValue,
    newValue: snapshot(order),
  });
  res.json(order);
}

export async function reschedule(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await workOrderService.getById(id, req.user));
  const order = await workOrderService.reschedule(id, req.user, req.body);
  await writeAudit({
    req,
    action: 'update',
    entity: 'work_order',
    entityId: id,
    oldValue,
    newValue: snapshot(order),
  });
  res.json(order);
}

export async function cancel(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await workOrderService.getById(id, req.user));
  const order = await workOrderService.cancel(id, req.user);
  await writeAudit({
    req,
    action: 'update',
    entity: 'work_order',
    entityId: id,
    oldValue,
    newValue: snapshot(order),
  });
  res.json(order);
}

export async function addItem(req, res) {
  const id = parseId(req.params.id);
  const order = await workOrderService.addItem(id, req.user, req.body);
  await writeAudit({
    req,
    action: 'update',
    entity: 'work_order',
    entityId: id,
    newValue: snapshot(order),
  });
  res.json(order);
}

export async function removeItem(req, res) {
  const id = parseId(req.params.id);
  const itemId = parseId(req.params.itemId);
  const order = await workOrderService.removeItem(id, itemId, req.user);
  await writeAudit({
    req,
    action: 'update',
    entity: 'work_order',
    entityId: id,
    newValue: snapshot(order),
  });
  res.json(order);
}

export async function decide(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await workOrderService.getById(id, req.user));
  const order = await workOrderService.decide(id, req.user, req.body);
  await writeAudit({
    req,
    action: 'update',
    entity: 'work_order',
    entityId: id,
    oldValue,
    newValue: snapshot(order),
  });
  res.json(order);
}

export async function markReady(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await workOrderService.getById(id, req.user));
  const order = await workOrderService.markReady(id, req.user);
  await writeAudit({
    req,
    action: 'update',
    entity: 'work_order',
    entityId: id,
    oldValue,
    newValue: snapshot(order),
  });
  res.json(order);
}

export async function sendApproval(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await workOrderService.getById(id, req.user));
  const order = await workOrderService.sendApproval(id, req.user);
  await writeAudit({
    req,
    action: 'update',
    entity: 'work_order',
    entityId: id,
    oldValue,
    newValue: snapshot(order),
  });
  res.json(order);
}

export async function getUnpaid(req, res) {
  res.json(await workOrderService.getUnpaid());
}

export async function pay(req, res) {
  const id = parseId(req.params.id);
  const order = await workOrderService.pay(id, req.user, req.body);
  await writeAudit({
    req,
    action: 'create',
    entity: 'payment',
    entityId: order.payment?.id,
    newValue: {
      workOrderId: id,
      amount: order.payment?.amount,
      method: order.payment?.method,
    },
  });
  res.status(201).json(order);
}

export async function close(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await workOrderService.getById(id, req.user));
  const order = await workOrderService.close(id, req.user);
  await writeAudit({
    req,
    action: 'update',
    entity: 'work_order',
    entityId: id,
    oldValue,
    newValue: snapshot(order),
  });
  res.json(order);
}

function sendPdf(res, file) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
  res.send(file.content);
}

export async function downloadAct(req, res) {
  sendPdf(res, await workOrderService.getActFile(parseId(req.params.id), req.user));
}

export async function downloadReceipt(req, res) {
  sendPdf(res, await workOrderService.getReceiptFile(parseId(req.params.id), req.user));
}

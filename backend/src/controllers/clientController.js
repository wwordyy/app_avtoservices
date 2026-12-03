import * as clientService from '../services/clientService.js';
import { writeAudit } from '../services/auditService.js';
import { parseId } from '../utils/parseId.js';

function snapshot(client) {
  return { fullName: client.fullName, phone: client.phone, email: client.email };
}

export async function getAll(req, res) {
  res.json(await clientService.getAll(req.query.q));
}

export async function getById(req, res) {
  res.json(await clientService.getById(parseId(req.params.id)));
}

export async function create(req, res) {
  const { fullName, phone } = req.body;
  const email = req.body.email || null;
  const client = await clientService.create({
    fullName,
    phone,
    email,
    personalDataConsent: req.body.personalDataConsent,
  });
  await writeAudit({
    req,
    action: 'create',
    entity: 'client',
    entityId: client.id,
    newValue: snapshot(client),
  });
  res.status(201).json(client);
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  const oldValue = await clientService.getById(id);
  const { fullName, phone } = req.body;
  const email = req.body.email || null;
  const client = await clientService.update(id, { fullName, phone, email });
  await writeAudit({
    req,
    action: 'update',
    entity: 'client',
    entityId: id,
    oldValue: snapshot(oldValue),
    newValue: snapshot(client),
  });
  res.json(client);
}

export async function updateMe(req, res) {
  req.params.id = String(req.user.id);
  return update(req, res);
}

export async function resetPassword(req, res) {
  const id = parseId(req.params.id);
  const result = await clientService.resetPassword(id);
  await writeAudit({
    req,
    action: 'reset_password',
    entity: 'client',
    entityId: id,
  });
  res.json(result);
}

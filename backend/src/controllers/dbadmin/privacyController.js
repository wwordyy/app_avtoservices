import * as privacyService from '../../services/privacyService.js';
import * as clientService from '../../services/clientService.js';
import { writeAudit } from '../../services/auditService.js';
import { parseId } from '../../utils/parseId.js';

export async function search(req, res) {
  res.json(await privacyService.findClients(req.query.q));
}

export async function decrypt(req, res) {
  const id = parseId(req.params.id);
  const client = await privacyService.presentDecrypted(id);
  await writeAudit({ req, action: 'decrypt', entity: 'client', entityId: id });
  res.json(client);
}

export async function resetPassword(req, res) {
  const id = parseId(req.params.id);
  const result = await clientService.resetPassword(id);
  await writeAudit({ req, action: 'reset_password', entity: 'client', entityId: id });
  res.json(result);
}

export async function ban(req, res) {
  const id = parseId(req.params.id);
  const oldValue = await privacyService.getClient(id);
  const client = await privacyService.ban(id, req.body.reason);
  await writeAudit({
    req,
    action: 'ban',
    entity: 'client',
    entityId: id,
    oldValue: { bannedAt: oldValue.bannedAt, banReason: oldValue.banReason },
    newValue: { bannedAt: client.bannedAt, banReason: client.banReason },
  });
  res.json(client);
}

export async function unban(req, res) {
  const id = parseId(req.params.id);
  const oldValue = await privacyService.getClient(id);
  const client = await privacyService.unban(id);
  await writeAudit({
    req,
    action: 'unban',
    entity: 'client',
    entityId: id,
    oldValue: { bannedAt: oldValue.bannedAt, banReason: oldValue.banReason },
    newValue: { bannedAt: client.bannedAt, banReason: client.banReason },
  });
  res.json(client);
}

export async function forget(req, res) {
  const result = await privacyService.forgetClient(parseId(req.params.id));
  await writeAudit({
    req,
    action: result.action,
    entity: 'client',
    entityId: result.id,
    oldValue: result.oldValue,
    newValue: { action: result.action },
  });
  res.json({ action: result.action, id: result.id });
}

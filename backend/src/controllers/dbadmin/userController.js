import * as userService from '../../services/userService.js';
import { writeAudit } from '../../services/auditService.js';
import { parseId } from '../../utils/parseId.js';

function snapshot(user) {
  return {
    fullName: user.fullName,
    login: user.login,
    role: user.role?.name,
    bannedAt: user.bannedAt ?? null,
    banReason: user.banReason ?? null,
    specialization: user.mechanic?.specialization ?? null,
    ratePerHour: user.mechanic?.ratePerHour != null ? Number(user.mechanic.ratePerHour) : null,
  };
}

function bodyFields(req) {
  return {
    fullName: req.body.fullName,
    login: req.body.login,
    roleId: req.body.roleId,
    specialization: req.body.specialization || null,
    ratePerHour: req.body.ratePerHour,
    personalDataConsent: req.body.personalDataConsent,
  };
}

export async function getRoles(req, res) {
  res.json(await userService.getRoles());
}

export async function getAll(req, res) {
  res.json(await userService.getAll());
}

export async function decrypt(req, res) {
  const id = parseId(req.params.id);
  const user = await userService.presentDecrypted(id);
  await writeAudit({ req, action: 'decrypt', entity: 'user', entityId: id });
  res.json(user);
}

export async function create(req, res) {
  const user = await userService.create(bodyFields(req));
  await writeAudit({
    req,
    action: 'create',
    entity: 'user',
    entityId: user.id,
    newValue: snapshot(user),
  });
  res.status(201).json(user);
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  const oldValue = await userService.getById(id);
  const user = await userService.update(id, bodyFields(req), req.user.id);
  await writeAudit({
    req,
    action: 'update',
    entity: 'user',
    entityId: id,
    oldValue: snapshot(oldValue),
    newValue: snapshot(user),
  });
  res.json(user);
}

export async function remove(req, res) {
  const id = parseId(req.params.id);
  const oldValue = await userService.getById(id);
  await userService.remove(id, req.user.id);
  await writeAudit({
    req,
    action: 'delete',
    entity: 'user',
    entityId: id,
    oldValue: snapshot(oldValue),
  });
  res.status(204).end();
}

export async function ban(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await userService.getById(id));
  const user = await userService.ban(id, req.body.reason, req.user.id);
  await writeAudit({
    req,
    action: 'ban',
    entity: 'user',
    entityId: id,
    oldValue,
    newValue: snapshot(user),
  });
  res.json(user);
}

export async function unban(req, res) {
  const id = parseId(req.params.id);
  const oldValue = snapshot(await userService.getById(id));
  const user = await userService.unban(id, req.user.id);
  await writeAudit({
    req,
    action: 'unban',
    entity: 'user',
    entityId: id,
    oldValue,
    newValue: snapshot(user),
  });
  res.json(user);
}

export async function resetPassword(req, res) {
  const id = parseId(req.params.id);
  const result = await userService.resetPassword(id);
  await writeAudit({
    req,
    action: 'reset_password',
    entity: 'user',
    entityId: id,
  });
  res.json(result);
}

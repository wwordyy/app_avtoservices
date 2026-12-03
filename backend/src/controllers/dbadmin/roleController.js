import * as roleService from '../../services/roleService.js';
import { writeAudit } from '../../services/auditService.js';
import { parseId } from '../../utils/parseId.js';

export async function getAll(req, res) {
  res.json(await roleService.getAll());
}

export async function create(req, res) {
  const role = await roleService.create({ name: req.body.name, access: req.body.access });
  await writeAudit({
    req,
    action: 'create',
    entity: 'role',
    entityId: role.id,
    newValue: { name: role.name, access: role.access },
  });
  res.status(201).json(role);
}

export async function remove(req, res) {
  const id = parseId(req.params.id);
  const oldValue = await roleService.getById(id);
  await roleService.remove(id);
  await writeAudit({
    req,
    action: 'delete',
    entity: 'role',
    entityId: id,
    oldValue: { name: oldValue.name, access: oldValue.access },
  });
  res.status(204).end();
}

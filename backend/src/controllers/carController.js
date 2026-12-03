import * as carService from '../services/carService.js';
import { writeAudit } from '../services/auditService.js';
import { parseId } from '../utils/parseId.js';

function snapshot(car) {
  return {
    clientId: car.clientId,
    vin: car.vin,
    plateNumber: car.plateNumber,
    makeModel: car.makeModel,
    mileage: car.mileage,
    photoUrl: car.photoUrl ?? null,
  };
}

export async function getAll(req, res) {
  const clientId = req.query.clientId ? parseId(req.query.clientId) : undefined;
  res.json(await carService.getAll(req.user, { q: req.query.q, clientId }));
}

export async function getById(req, res) {
  res.json(await carService.getById(parseId(req.params.id), req.user));
}

export async function create(req, res) {
  const car = await carService.create(req.user, req.body);
  await writeAudit({
    req,
    action: 'create',
    entity: 'car',
    entityId: car.id,
    newValue: snapshot(car),
  });
  res.status(201).json(car);
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  const oldValue = await carService.getById(id, req.user);
  const car = await carService.update(id, req.user, req.body);
  await writeAudit({
    req,
    action: 'update',
    entity: 'car',
    entityId: id,
    oldValue: snapshot(oldValue),
    newValue: snapshot(car),
  });
  res.json(car);
}

export async function setPhoto(req, res) {
  const id = parseId(req.params.id);
  const oldValue = await carService.getById(id, req.user);
  const car = await carService.setPhoto(id, req.user, req.file);
  await writeAudit({
    req,
    action: 'update',
    entity: 'car',
    entityId: id,
    oldValue: snapshot(oldValue),
    newValue: snapshot(car),
  });
  res.json(car);
}

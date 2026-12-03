import * as monitoringService from '../../services/monitoringService.js';

export async function getSnapshot(req, res) {
  res.json(await monitoringService.getSnapshot());
}

import { runIntegrity } from '../../services/integrityService.js';

export async function run(req, res) {
  res.json(await runIntegrity());
}

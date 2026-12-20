import { PgBoss } from 'pg-boss';
import type { DatabaseEndpoint } from '@slotshare/config';
// Factories only. Starting queues, schema initialization, consumers and notification handling are later gates.
export function prepareOperationalWorker(endpoint: DatabaseEndpoint) {
  if (endpoint.database !== 'slotshare_operational') throw new Error('Operational worker cannot use simulation database');
  return new PgBoss({connectionString:endpoint.url, schema:'slotshare_jobs'});
}
export function prepareEvaluationWorker(endpoint: DatabaseEndpoint) {
  if (endpoint.database !== 'slotshare_simulation') throw new Error('Evaluation worker cannot use operational database');
  return new PgBoss({connectionString:endpoint.url, schema:'slotshare_sim_jobs'});
}

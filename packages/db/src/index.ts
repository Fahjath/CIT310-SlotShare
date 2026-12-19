import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import type { DatabaseEndpoint } from '@slotshare/config';
export function createDatabase(endpoint: DatabaseEndpoint) {
  const pool = new Pool({ connectionString: endpoint.url, max: 2, connectionTimeoutMillis: 4000, query_timeout: 4000 });
  const db = drizzle(pool);
  return { db, close: () => pool.end() };
}
export async function probeDatabase(endpoint: DatabaseEndpoint) {
  const connection = createDatabase(endpoint);
  try {
    const result = await connection.db.execute(sql<
      { database: string; role: string; version_num: string; is_superuser: string }
    >`SELECT current_database() AS database, current_user AS role, current_setting('server_version_num') AS version_num, current_setting('is_superuser') AS is_superuser`);
    const row = result.rows[0];
    if (!row || row.database !== endpoint.database || row.role !== endpoint.user ||
       String(row.version_num).slice(0,2) !== '18' || row.is_superuser !== 'off') {
      throw new Error('Unexpected or privileged database identity');
    }
    return {database:String(row.database), role:String(row.role), versionNum:String(row.version_num)};
  } finally { await connection.close(); }
}

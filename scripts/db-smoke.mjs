import {parseDatabaseConfig} from '@slotshare/config';
import {probeDatabase} from '@slotshare/db';
import pg from 'pg';
const {Client}=pg;
async function rejectCrossLogin(from,to) {
  const target=new URL(to.url);
  const wrong=new URL(from.url);
  target.username=wrong.username; target.password=wrong.password;
  const client=new Client({connectionString:target.href,connectionTimeoutMillis:4000});
  try { await client.connect(); }
  catch (error) {
    if (error.code==='28P01' || error.code==='28000') return;
    throw Error('Unexpected failure during cross-role probe',{cause:error});
  } finally { await client.end().catch(()=>{}); }
  throw Error('Unexpected cross-instance login success');
}
try {
  const {operational,simulation}=parseDatabaseConfig(process.env);
  for (const endpoint of [operational,simulation]) {
    const info=await probeDatabase(endpoint);
    console.log('PASS Drizzle PostgreSQL '+info.versionNum+' '+info.database+' with non-superuser '+info.role);
  }
  await rejectCrossLogin(operational,simulation);
  await rejectCrossLogin(simulation,operational);
  console.log('PASS operational and simulation runtime credentials rejected across instances');
} catch {console.error('Database smoke failed. Check local configuration, instances and privileges; no credentials logged.');process.exitCode=1;}

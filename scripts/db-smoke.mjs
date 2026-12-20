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
let stage='configuration';
try {
  const {operational,simulation}=parseDatabaseConfig(process.env);
  for (const endpoint of [operational,simulation]) {
    stage=endpoint.database+' runtime connection';
    const info=await probeDatabase(endpoint);
    console.log('PASS Drizzle PostgreSQL '+info.versionNum+' '+info.database+' with non-superuser '+info.role);
  }
  stage='operational credentials rejected by simulation';
  await rejectCrossLogin(operational,simulation);
  stage='simulation credentials rejected by operational';
  await rejectCrossLogin(simulation,operational);
  console.log('PASS operational and simulation runtime credentials rejected across instances');
} catch (error) {
  // Never print error messages, queries, URLs, environment values or stacks.
  const codes=new Set();
  const seen=new Set();
  function collect(value) {
    if (!value || typeof value!=='object' || seen.has(value)) return;
    seen.add(value);
    if (typeof value.code==='string' && /^(?:[0-9A-Z]{5}|E[A-Z_]{2,30})$/.test(value.code)) codes.add(value.code);
    collect(value.cause);
    if (Array.isArray(value.errors)) value.errors.forEach(collect);
  }
  collect(error);
  console.error('Database smoke failed at '+stage+'; error codes: '+([...codes].join(', ') || 'unavailable')+'. No credentials logged.');
  process.exitCode=1;
}

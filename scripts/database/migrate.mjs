import {createHash} from 'node:crypto';
import {readdir,readFile} from 'node:fs/promises';
import pg from 'pg';
import {parseDatabaseConfig} from '@slotshare/config';
const {Client}=pg;
export const scopes=['operational','simulation'];
export const schemaOf=scope=>scope==='operational'?'slotshare':'slotshare_sim';
export const hash=value=>createHash('sha256').update(value).digest('hex');
export function endpoints(env=process.env) {
 const config=parseDatabaseConfig(env);
 const secrets=[env.OP_ADMIN_PASSWORD,env.SIM_ADMIN_PASSWORD,decodeURIComponent(new URL(config.operational.url).password),decodeURIComponent(new URL(config.simulation.url).password)];
 if(secrets.some(s=>!s)||new Set(secrets).size!==4)throw Error('Four distinct local passwords required');
 return Object.fromEntries(scopes.map(scope=>{
  const prefix=scope==='operational'?'op':'sim', endpoint=config[scope];
  const adminPassword=env[prefix.toUpperCase()+'_ADMIN_PASSWORD'];
  if(!adminPassword || adminPassword===decodeURIComponent(new URL(endpoint.url).password)) throw Error('Missing distinct local admin password');
  const url=new URL(endpoint.url);url.username='slotshare_'+prefix+'_admin';url.password=adminPassword;
  return [scope,{...endpoint,adminUrl:url.href,admin:decodeURIComponent(url.username)}];
 }));
}
export async function connect(endpoint,admin=false) {
 const client=new Client({connectionString:admin?endpoint.adminUrl:endpoint.url,connectionTimeoutMillis:5000,statement_timeout:15000,lock_timeout:10000});
 await client.connect();
 try {
  const {rows:[r]}=await client.query("SELECT current_database() db,current_user usr,current_setting('server_version_num') version,current_setting('is_superuser') superuser");
  if(r.db!==endpoint.database||r.usr!==(admin?endpoint.admin:endpoint.user)||!r.version.startsWith('18')||r.superuser!==(admin?'on':'off')) throw Error('Unexpected DB identity');
  await client.query("SET TIME ZONE 'UTC'");
  return client;
 } catch(e){await client.end();throw e;}
}
export async function migrationFiles(scope) {
 if(!scopes.includes(scope))throw Error('Unknown database scope');
 const dir=new URL('../../packages/db/migrations/'+scope+'/',import.meta.url);
 const names=(await readdir(dir)).filter(n=>n.endsWith('.sql')).sort();
 if(!names.length||names.some((n,i)=>!new RegExp('^'+String(i+1).padStart(4,'0')+'_[a-z_]+\\.sql$').test(n)))throw Error('Invalid migration sequence');
 return Promise.all(names.map(async name=>{const sql=await readFile(new URL(name,dir),'utf8');return {name,sql,checksum:hash(sql)};}));
}
export async function migrate(client,scope,files) {
 files??=await migrationFiles(scope);
 const applied=[];
 // A session-level lock serializes two independent migration invocations in this database.
 await client.query("SELECT pg_advisory_lock(hashtextextended('slotshare:migrate',0))");
 try {
  await client.query('BEGIN');
  try {
   await client.query('CREATE SCHEMA IF NOT EXISTS slotshare_meta');
   await client.query('REVOKE ALL ON SCHEMA slotshare_meta FROM PUBLIC');
   await client.query('CREATE TABLE IF NOT EXISTS slotshare_meta.migrations(name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT clock_timestamp())');
   await client.query('CREATE TABLE IF NOT EXISTS slotshare_meta.seed_runs(name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT clock_timestamp())');
   const {rows}=await client.query('SELECT name,checksum FROM slotshare_meta.migrations ORDER BY name');
   for(let i=0;i<rows.length;i++){if(!files[i]||rows[i].name!==files[i].name||rows[i].checksum!==files[i].checksum)throw Error('Migration history mismatch: '+rows[i].name);}
   for(const f of files.slice(rows.length)){
    if(hash(f.sql)!==f.checksum)throw Error('Migration checksum invalid: '+f.name);
    await client.query(f.sql);
    await client.query('INSERT INTO slotshare_meta.migrations(name,checksum) VALUES($1,$2)',[f.name,f.checksum]);
    applied.push(f.name);
   }
   await client.query('COMMIT');
   return applied;
  } catch(e){await client.query('ROLLBACK');throw e;}
 } finally {await client.query("SELECT pg_advisory_unlock(hashtextextended('slotshare:migrate',0))");}
}
export async function runBoth(task,env=process.env) {
 const config=endpoints(env);
 for(const scope of scopes){const c=await connect(config[scope],true);try{await task(c,scope,config[scope]);}finally{await c.end();}}
}

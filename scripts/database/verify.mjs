import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,migrationFiles,schemaOf} from './migrate.mjs';
import {generateSchema} from './generate-schema.mjs';
import {fixtureName} from './seed.mjs';
export async function snapshot(c,scope){
 const schema=schemaOf(scope);
 const {rows:tables}=await c.query('SELECT tablename FROM pg_tables WHERE schemaname=$1 ORDER BY tablename',[schema]);
 const result={};
 for(const {tablename} of tables){
  const {rows:[r]}=await c.query('SELECT count(*)::int n, coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),\'[]\')::text data FROM "'+schema+'"."'+tablename+'" t');
  result[tablename]={count:r.n,digest:hash(r.data)};
 }
 return result;
}
export async function verify(c,scope){
 const schema=schemaOf(scope);
 const mapping=await generateSchema(c,scope);assert.equal(mapping.tables,scope==='operational'?35:5);assert.equal(mapping.views,scope==='operational'?1:0);
 const files=await migrationFiles(scope);
 const ref=scope==='operational'?'operational-reference-v1.1.sql':'simulation-reference-v1.0.sql';
 const reference=await readFile(new URL('../../docs/baseline/'+ref,import.meta.url),'utf8');
 const transformed=reference.replace('BEGIN;\n','').replace('SET search_path TO','SET LOCAL search_path TO').slice(0,-('COMMIT;\n'.length));
 assert.equal(files[0].sql,'-- Versioned from the approved design reference; transaction owned by the migration runner.\n'+transformed);
 const expected=files.map(({name,checksum})=>({name,checksum}));
 assert.deepEqual((await c.query('SELECT name,checksum FROM slotshare_meta.migrations ORDER BY name')).rows,expected);
 assert.deepEqual((await c.query('SELECT name,checksum FROM slotshare_meta.seed_runs ORDER BY name')).rows,[{name:fixtureName,checksum:hash(await readFile(new URL('./seed.mjs',import.meta.url)))}]);
 const counts=await snapshot(c,scope);
 const {rows:constraints}=await c.query('SELECT con.contype,count(*)::int AS n FROM pg_constraint con JOIN pg_namespace n ON n.oid=con.connamespace WHERE n.nspname=$1 GROUP BY con.contype ORDER BY con.contype',[schema]);
 const {rows:[idx]}=await c.query('SELECT count(*)::int n FROM pg_indexes WHERE schemaname=$1',[schema]);
 const actualConstraints=Object.fromEntries(constraints.map(r=>[r.contype,r.n]));
 assert.deepEqual(actualConstraints,scope==='operational'?{c:79,f:73,n:217,p:35,u:26,x:1}:{c:6,f:4,n:30,p:5,u:1});
 assert.equal(idx.n,scope==='operational'?88:6);
 if(scope==='operational'){
  assert.equal(counts.hospitals.count,1);assert.equal(counts.clinics.count,3);assert.equal(counts.doctors.count,6);assert.equal(counts.patients.count,24);
  assert.equal(counts.appointments.count,7);assert.equal(counts.waitlist_entries.count,17);assert.equal(counts.offers.count,2);assert.equal(counts.patient_consent_events.count,25);assert.equal(counts.capacity_units.count,33);assert.equal(counts.reservations.count,27);assert.equal(counts.matching_decisions.count,12);assert.equal(counts.sessions.count,0);assert.equal(counts.password_reset_tokens.count,0);
  const {rows:[r]}=await c.query(`SELECT (SELECT count(*)::int FROM slotshare.accounts WHERE active OR password_hash<>'!SYNTHETIC_NO_LOGIN!' OR email NOT LIKE '%@slotshare.example.test') AS unsafe,
    (SELECT count(*)::int FROM slotshare.patients WHERE contact_phone IS NOT NULL OR contact_email NOT LIKE '%@slotshare.example.test') AS contacts,
    (SELECT count(*)::int FROM slotshare.reservations WHERE status='HELD') AS held,
    (SELECT count(*)::int FROM slotshare.notifications WHERE channel<>'IN_APP') AS external,
    (SELECT count(*)::int FROM slotshare.recovery_event_read_model WHERE outcome='WAITLIST_RECOVERED') AS recovered,
    (SELECT count(*)::int FROM slotshare.offers o JOIN slotshare.matching_decisions d ON d.matching_run_id=o.matching_run_id AND d.entry_id=o.entry_id WHERE d.rank_no<>1) AS wrongly_ranked`);
  assert.deepEqual(r,{unsafe:0,contacts:0,held:3,external:0,recovered:1,wrongly_ranked:0});
  assert.equal((await c.query("SELECT count(*)::int n FROM pg_extension WHERE extname='btree_gist'")).rows[0].n,1);
 }else{
  assert.equal(counts.scenarios.count,1);assert.equal(counts.experiments.count,1);assert.equal(counts.experiment_runs.count,2);
  assert.equal(counts.simulation_events.count,0);assert.equal(counts.experiment_metrics.count,0);
  const {rows:[r]}=await c.query("SELECT count(*)::int n,count(DISTINCT simulated_seed)::int seeds FROM slotshare_sim.experiment_runs WHERE status='PENDING'");assert.deepEqual(r,{n:2,seeds:1});
 }
 const {rows:[other]}=await c.query('SELECT count(*)::int n FROM pg_namespace WHERE nspname=$1',[scope==='operational'?'slotshare_sim':'slotshare']);assert.equal(other.n,0);
 return {mapping,constraints:Object.fromEntries(constraints.map(r=>[r.contype,r.n])),indexes:idx.n,counts:Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,v.count])),digest:hash(JSON.stringify(counts))};
}

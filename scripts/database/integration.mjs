import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import pg from 'pg';
import {connect,endpoints,hash,migrate,migrationFiles,scopes} from './migrate.mjs';
import {clock,id,seed} from './seed.mjs';
import {verify,snapshot} from './verify.mjs';
import {createOperationalDatabase,createSimulationDatabase,operationalSchema,simulationSchema} from '@slotshare/db';
const {Client}=pg;
const t=(name)=>console.log('PASS '+name);
export const evidence=[];
async function test(name,fn){await fn();evidence.push(name);t(name);}
async function errorCode(action,code){await assert.rejects(action,e=>e.code===code,'Expected PostgreSQL SQLSTATE '+code);}
async function negative(c,sql,params,code){
 await c.query('SAVEPOINT negative_case');
 try{await errorCode(()=>c.query(sql,params),code);}
 finally{await c.query('ROLLBACK TO SAVEPOINT negative_case');await c.query('RELEASE SAVEPOINT negative_case');}
}
async function transaction(c,fn){await c.query('BEGIN');try{await fn();}finally{await c.query('ROLLBACK');}}
const P=i=>id('patient-'+i),D=i=>id('doctor-'+i),S=i=>id('service-'+i),A=i=>id('appt-'+i),U=(k,i)=>id('unit-'+k+'-'+i);
const staff=id('account-reception'), pv=id('policy-1'), offer=id('offer-0');
const apptSQL='INSERT INTO slotshare.appointments(appointment_id,patient_id,service_id,doctor_id,policy_version_id,starts_at,ends_at,status,booked_by_account_id) VALUES($1,$2,$3,$4,$5,$6,$7,\'BOOKED\',$8)';
const reserveSQL="INSERT INTO slotshare.reservations(reservation_id,unit_id,appointment_id,starts_at,ends_at,status) VALUES($1,$2,$3,$4,$5,'BOOKED')";
async function appointment(c,key,patient,doctor,start,end){await c.query(apptSQL,[id(key),P(patient),S(doctor%3),D(doctor),pv,start,end,staff]);}
async function reservation(c,key,unit,appt,start,end){await c.query(reserveSQL,[id(key),unit,id(appt),start,end]);}
async function opTests(admin,app,endpoint){
 await transaction(app,async()=>{
  await test('one active hospital',()=>negative(app,"INSERT INTO slotshare.hospitals(name_en,timezone_name) VALUES('Demo duplicate','Asia/Colombo')",[],'23505'));
  await test('case-insensitive duplicate account email',()=>negative(app,"INSERT INTO slotshare.accounts(email,password_hash,role,staff_locale) VALUES('RECEPTION@slotshare.example.test','!NO_LOGIN!','RECEPTIONIST','en')",[],'23505'));
  await test('invalid account locale/role combination',()=>negative(app,"INSERT INTO slotshare.accounts(email,password_hash,role,staff_locale) VALUES('invalid@example.test','!NO_LOGIN!','PATIENT','en')",[],'23514'));
  await test('runtime cannot grant evaluation entitlement',()=>negative(app,'UPDATE slotshare.accounts SET evaluation_allowed=true WHERE account_id=$1',[staff],'42501'));
  await test('invalid capacity identity',()=>negative(app,"INSERT INTO slotshare.capacity_units(kind,patient_id,doctor_id) VALUES('PATIENT',$1,$2)",[P(8),D(0)],'23514'));
  await test('invalid appointment interval',()=>negative(app,apptSQL,[id('bad-interval'),P(8),S(0),D(0),pv,'2027-01-15T06:00Z','2027-01-15T05:00Z',staff],'23514'));
  await test('doctor-service composite foreign key',()=>negative(app,apptSQL,[id('bad-service'),P(8),S(1),D(0),pv,'2027-01-15T06:00Z','2027-01-15T06:20Z',staff],'23503'));
  await test('duplicate active waitlist with NULL original appointment',()=>negative(app,`INSERT INTO slotshare.waitlist_entries(patient_id,service_id,consent_event_id,acceptable_from,acceptable_until,min_notice_minutes,status) SELECT patient_id,service_id,consent_event_id,acceptable_from,acceptable_until,min_notice_minutes,status FROM slotshare.waitlist_entries WHERE entry_id=$1`,[id('wait-6')],'23505'));
  await test('waitlist consent belongs to correct patient',()=>negative(app,`INSERT INTO slotshare.waitlist_entries(patient_id,service_id,consent_event_id,acceptable_from,acceptable_until,min_notice_minutes,status) VALUES($1,$2,$3,'2027-01-15','2027-01-16',60,'ACTIVE')`,[P(23),S(0),id('consent-6')],'23503'));
  await test('staff-assisted consent rejects missing evidence',()=>negative(app,`INSERT INTO slotshare.patient_consent_events(patient_id,purpose,granted,recorded_by_account_id,offer_id) VALUES($1,'STAFF_ASSISTED_OFFER_RESPONSE',true,$2,$3)`,[P(6),staff,offer],'23514'));
  await test('staff consent cannot bind another patient offer',()=>negative(app,`INSERT INTO slotshare.patient_consent_events(patient_id,purpose,granted,recorded_by_account_id,offer_id,evidence_ref) VALUES($1,'STAFF_ASSISTED_OFFER_RESPONSE',true,$2,$3,'DEMO')`,[P(7),staff,offer],'23503'));
  await test('offer response cannot reuse unrelated consent',()=>negative(app,`UPDATE slotshare.offers SET status='DECLINED',resolved_at=$1,response_actor_id=$2,response_consent_event_id=$3 WHERE offer_id=$4`,[clock,staff,id('consent-6'),offer],'23503'));
  await test('offer expiry cannot exceed visit start',()=>negative(app,"INSERT INTO slotshare.offers(opportunity_id,matching_run_id,entry_id,patient_id,doctor_id,service_id,starts_at,ends_at,created_at,expires_at,status) SELECT opportunity_id,matching_run_id,entry_id,patient_id,doctor_id,service_id,starts_at,ends_at,created_at,ends_at,'ACTIVE' FROM slotshare.offers WHERE offer_id=$1",[offer],'23514'));
  await test('one active offer per opportunity',()=>negative(app,`INSERT INTO slotshare.offers(opportunity_id,matching_run_id,entry_id,patient_id,doctor_id,service_id,starts_at,ends_at,created_at,expires_at,status)
  SELECT o.opportunity_id,o.matching_run_id,w.entry_id,w.patient_id,o.doctor_id,o.service_id,o.starts_at,o.ends_at,o.created_at,o.expires_at,'ACTIVE' FROM slotshare.offers o JOIN slotshare.waitlist_entries w ON w.entry_id=$1 WHERE o.offer_id=$2`,[id('wait-9'),offer],'23505'));
  await test('one active offer per patient across opportunities',async()=>{
   const release=id('release-test'),opp=id('opp-test'),match=id('match-test');
   await app.query("INSERT INTO slotshare.release_events(release_event_id,appointment_id,reason_code,original_starts_at,original_ends_at,eligible_at_release,eligibility_reason_code,correlation_id) VALUES($1,$2,'FIXTURE','2027-01-12T05:00Z','2027-01-12T05:20Z',true,'ELIGIBLE',$3)",[release,A(3),id('test-corr')]);
   await app.query("INSERT INTO slotshare.recovery_opportunities(opportunity_id,release_event_id,policy_version_id,status) VALUES($1,$2,$3,'OPEN')",[opp,release,pv]);
   await app.query("INSERT INTO slotshare.matching_runs(matching_run_id,opportunity_id,policy_version_id,strategy,strategy_version,decided_at) VALUES($1,$2,$3,'FAIR','1.0',$4)",[match,opp,pv,clock]);
   await app.query("INSERT INTO slotshare.matching_decisions(matching_run_id,entry_id,eligible,reason_codes,priority_band,total_score,rank_no) VALUES($1,$2,true,'[]',1,50,1)",[match,id('wait-6')]);
   await negative(app,`INSERT INTO slotshare.offers(opportunity_id,matching_run_id,entry_id,patient_id,doctor_id,service_id,starts_at,ends_at,created_at,expires_at,status)
    SELECT $1,$2,entry_id,patient_id,doctor_id,service_id,starts_at,ends_at,created_at,expires_at,'ACTIVE' FROM slotshare.offers WHERE offer_id=$3`,[opp,match,offer],'23505');
  });
  await test('active hold blocks ordinary booking for doctor, patient and room',async()=>{
   await appointment(app,'hold-test-appt',8,0,'2027-01-11T06:00Z','2027-01-11T06:20Z');
   for(const unit of [U('doctor',0),U('patient',6),U('room',0)])
    await negative(app,reserveSQL,[id('hold-test-'+unit),unit,id('hold-test-appt'),'2027-01-11T06:00Z','2027-01-11T06:20Z'],'23P01');
  });
  await test('one logical release per appointment',()=>negative(app,`INSERT INTO slotshare.release_events(appointment_id,reason_code,original_starts_at,original_ends_at,eligible_at_release,eligibility_reason_code,correlation_id) SELECT appointment_id,reason_code,original_starts_at,original_ends_at,eligible_at_release,eligibility_reason_code,correlation_id FROM slotshare.release_events WHERE release_event_id=$1`,[id('release-0')],'23505'));
  await test('outbox logical key and consumer receipt unique',async()=>{
   await negative(app,"INSERT INTO slotshare.outbox_events(event_type,logical_key,aggregate_id,payload,correlation_id) VALUES('X','fixture:offer:0',$1,'{}',$2)",[offer,id('test-corr')],'23505');
   await negative(app,"INSERT INTO slotshare.consumer_receipts(consumer_name,event_id) VALUES('fixture-notification',$1)",[id('outbox-0')],'23505');
  });
  await test('notification recipient/channel/template uniqueness',()=>negative(app,`INSERT INTO slotshare.notifications(event_id,patient_id,channel,template_key,template_version,resolved_locale,subject,body,status) SELECT event_id,patient_id,channel,template_key,template_version,resolved_locale,subject,body,status FROM slotshare.notifications WHERE notification_id=$1`,[id('notice-0')],'23505'));
  await test('idempotency scope prevents duplicate request key',async()=>{
   const q="INSERT INTO slotshare.idempotency_keys(account_id,operation_code,request_key,request_hash,expires_at) VALUES($1,'TEST','request-1','fixture',clock_timestamp()+interval '1 hour')";
   await app.query(q,[staff]);await negative(app,q,[staff],'23505');
  });
  await test('appointment and offer reservations have exclusive owner',()=>negative(app,"INSERT INTO slotshare.reservations(unit_id,appointment_id,offer_id,starts_at,ends_at,status) VALUES($1,$2,$3,'2027-02-01','2027-02-02','RELEASED')",[U('doctor',0),A(0),offer],'23514'));
  await test('audit, consent, release, decision and policy history immutable to runtime',async()=>{
   for(const table of ['audit_events','patient_consent_events','release_events','matching_decisions','policy_versions']){
    await negative(app,'DELETE FROM slotshare.'+table,[],'42501');
   }
   await negative(app,"UPDATE slotshare.audit_events SET action_code='TAMPERED'",[],'42501');
   await negative(app,"UPDATE slotshare.patient_consent_events SET granted=false",[],'42501');
  });
  await test('immutable appointment time, offer deadline, notification content and outbox payload',async()=>{
   await negative(app,"UPDATE slotshare.appointments SET starts_at=starts_at+interval '1 minute'",[],'42501');
   await negative(app,"UPDATE slotshare.offers SET expires_at=starts_at",[],'42501');
   await negative(app,"UPDATE slotshare.notifications SET body='TAMPERED'",[],'42501');
   await negative(app,"UPDATE slotshare.outbox_events SET payload='{}'",[],'42501');
  });
  await test('runtime denied schema creation, metadata and simulation schema access',async()=>{
   await negative(app,'CREATE TABLE slotshare.forbidden(id int)',[],'42501');
   await negative(app,'CREATE TABLE public.forbidden(id int)',[],'42501');
   await negative(app,'SELECT * FROM slotshare_meta.migrations',[],'42501');
   await negative(app,'SELECT * FROM slotshare_sim.scenarios',[],'42P01');
  });
  await test('consent order identity advances despite equal/regressed event wall time',async()=>{
   await app.query('SELECT unit_id FROM slotshare.capacity_units WHERE unit_id=$1 FOR UPDATE',[U('patient',6)]);
   const q="INSERT INTO slotshare.patient_consent_events(patient_id,purpose,granted,recorded_by_account_id,occurred_at,offer_id,evidence_ref) VALUES($1,'STAFF_ASSISTED_OFFER_RESPONSE',$2,$3,$4,$5,'DEMO') RETURNING consent_order";
   const a=(await app.query(q,[P(6),true,staff,clock,offer])).rows[0],b=(await app.query(q,[P(6),false,staff,'2027-01-10T00:00Z',offer])).rows[0];
   assert(BigInt(b.consent_order)>BigInt(a.consent_order));
   const latest=(await app.query("SELECT granted FROM slotshare.patient_consent_events WHERE patient_id=$1 AND offer_id=$2 ORDER BY consent_order DESC LIMIT 1",[P(6),offer])).rows[0];assert.equal(latest.granted,false);
  });
 });
 await test('admin database constraint restricts evaluation to SYSTEM_ADMIN',async()=>{await transaction(admin,()=>negative(admin,'UPDATE slotshare.accounts SET evaluation_allowed=true WHERE account_id=$1',[staff],'23514'));});
 await test('actual concurrent competing bookings: one commits, loser rolls back, adjacent interval succeeds',async()=>{
  const a=await connect(endpoint),b=await connect(endpoint);
  const start='2027-01-15T06:00Z',end='2027-01-15T06:20Z',bufferEnd='2027-01-15T06:25Z';
  const keys=['concurrent-a','concurrent-b','concurrent-c'];
  try{
   await a.query('BEGIN');await b.query('BEGIN');
   await appointment(a,keys[0],8,0,start,end);await appointment(b,keys[1],9,0,start,end);
   // Both transactions book their patient and the exclusive doctor; winner also books room.
   await reservation(a,'concurrent-p-a',U('patient',8),keys[0],start,end);
   await reservation(b,'concurrent-p-b',U('patient',9),keys[1],start,end);
   await reservation(a,'concurrent-d-a',U('doctor',0),keys[0],start,bufferEnd);
   await reservation(a,'concurrent-r-a',U('room',0),keys[0],start,bufferEnd);
   const pid=(await b.query('SELECT pg_backend_pid() pid')).rows[0].pid;
   const pending=reservation(b,'concurrent-d-b',U('doctor',0),keys[1],start,bufferEnd).then(()=>({ok:true}),error=>({ok:false,code:error.code}));
   let blocked=false;
   for(let i=0;i<30;i++){const {rows:[r]}=await admin.query('SELECT wait_event_type FROM pg_stat_activity WHERE pid=$1',[pid]);if(r?.wait_event_type==='Lock'){blocked=true;break;}await delay(50);}
   assert(blocked,'Concurrent loser was not observed waiting on PostgreSQL lock');
   await a.query('COMMIT');const result=await pending;assert.deepEqual(result,{ok:false,code:'23P01'});await b.query('ROLLBACK');
   const {rows:[r]}=await admin.query('SELECT count(*)::int n FROM slotshare.appointments WHERE appointment_id=ANY($1::uuid[])',[keys.slice(0,2).map(id)]);assert.equal(r.n,1);
   const {rows:[s]}=await admin.query('SELECT count(*)::int n FROM slotshare.reservations WHERE appointment_id=$1',[id(keys[1])]);assert.equal(s.n,0);
   await a.query('BEGIN');
   await appointment(a,keys[2],9,0,bufferEnd,'2027-01-15T06:45Z');
   await reservation(a,'concurrent-d-c',U('doctor',0),keys[2],bufferEnd,'2027-01-15T06:50Z');
   await a.query('ROLLBACK');
  }finally{
   await a.query('ROLLBACK').catch(()=>{});await b.query('ROLLBACK').catch(()=>{});await a.end();await b.end();
   await admin.query('DELETE FROM slotshare.reservations WHERE appointment_id=ANY($1::uuid[])',[keys.map(id)]);
   await admin.query('DELETE FROM slotshare.appointments WHERE appointment_id=ANY($1::uuid[])',[keys.map(id)]);
  }
 });
}
async function simTests(app){
 await transaction(app,async()=>{
  await test('simulation strategy check and paired repetition unique',async()=>{
   await negative(app,"INSERT INTO slotshare_sim.experiment_runs(experiment_id,strategy,strategy_version,repetition_no,simulated_seed,status) VALUES($1,'OTHER','1.0',1,31042,'PENDING')",[id('sim-experiment')],'23514');
   await negative(app,"INSERT INTO slotshare_sim.experiment_runs(experiment_id,strategy,strategy_version,repetition_no,simulated_seed,status) VALUES($1,'FIFO','1.0',1,31042,'PENDING')",[id('sim-experiment')],'23505');
  });
  await test('simulation runtime cannot access operational schema, edit inputs or delete results',async()=>{
   await negative(app,'SELECT * FROM slotshare.patients',[],'42P01');
   await negative(app,"UPDATE slotshare_sim.scenarios SET seed=999",[],'42501');
   await negative(app,'DELETE FROM slotshare_sim.experiment_metrics',[],'42501');
   await negative(app,'CREATE TABLE slotshare_sim.forbidden(id int)',[],'42501');
  });
 });
}
async function cross(from,to){
 const wrong=new URL(from.url),target=new URL(to.url);target.username=wrong.username;target.password=wrong.password;
 const c=new Client({connectionString:target.href,connectionTimeoutMillis:4000});
 try{await assert.rejects(()=>c.connect(),e=>['28P01','28000'].includes(e.code));}finally{await c.end().catch(()=>{});}
}
export async function integration(env,restore){
 const config=endpoints(env),results={};
 for(const scope of scopes){
  const c=await connect(config[scope],true),app=await connect(config[scope]);
  try{
   await test(scope+' migrations fresh or current, repeat is no-op',async()=>{const peer=await connect(config[scope],true);try{const both=await Promise.all([migrate(c,scope),migrate(peer,scope)]);assert([0,2].includes(both.flat().length));assert(both.some(x=>x.length===0));assert.deepEqual(await migrate(c,scope),[]);}finally{await peer.end();}});
   await test(scope+' checksum drift detected and refused',async()=>{const files=await migrationFiles(scope);const tampered=files.map((f,i)=>i?f:{...f,sql:f.sql+'\n-- modified',checksum:hash(f.sql+'\n-- modified')});await assert.rejects(()=>migrate(c,scope,tampered),/history mismatch/);});
   await test(scope+' failed migration atomic rollback',async()=>{const files=await migrationFiles(scope),sql='CREATE TABLE slotshare_meta.rollback_probe(id int); SELECT 1/0;';await errorCode(()=>migrate(c,scope,[...files,{name:'0003_failure_probe.sql',sql,checksum:hash(sql)}]),'22012');assert.equal((await c.query("SELECT to_regclass('slotshare_meta.rollback_probe') AS obj")).rows[0].obj,null);assert.equal((await c.query('SELECT count(*)::int n FROM slotshare_meta.migrations')).rows[0].n,2);});
   const initialSeed=(await c.query('SELECT count(*)::int n FROM slotshare_meta.seed_runs')).rows[0].n===0;
   if(initialSeed){
    await test(scope+' nonempty untracked database rejects seeding',async()=>{
     const table=scope==='operational'?'slotshare.hospitals':'slotshare_sim.scenarios';
     if(scope==='operational')await c.query("INSERT INTO slotshare.hospitals(name_en,timezone_name) VALUES('Synthetic guard marker','Asia/Colombo')");
     else await c.query("INSERT INTO slotshare_sim.scenarios(name,seed,generator_version,configuration,input_digest,synthetic_input) VALUES('Synthetic guard marker',1,'test','{}','test','{}')");
     try{await assert.rejects(()=>seed(c,scope),/requires empty domain/);assert.equal((await c.query('SELECT count(*)::int n FROM '+table)).rows[0].n,1);}
     finally{await c.query('DELETE FROM '+table);}
    });
    await test(scope+' seed transaction rolls back all rows on late failure',async()=>{
     const table=scope==='operational'?'slotshare.notifications':'slotshare_sim.experiment_runs';
     await c.query('ALTER TABLE '+table+' ADD CONSTRAINT fixture_test_failure CHECK(false)');
     try{await errorCode(()=>seed(c,scope),'23514');const after=await snapshot(c,scope);assert(Object.values(after).every(x=>x.count===0));assert.equal((await c.query('SELECT count(*)::int n FROM slotshare_meta.seed_runs')).rows[0].n,0);}
     finally{await c.query('ALTER TABLE '+table+' DROP CONSTRAINT fixture_test_failure');}
    });
   }
   await test(scope+' deterministic seed and repeat no-op',async()=>{await seed(c,scope);const before=await snapshot(c,scope);assert.equal(await seed(c,scope),false);assert.deepEqual(await snapshot(c,scope),before);});
   results[scope]=await verify(c,scope);
   await test(scope+' catalog mappings, fixture integrity, required indexes',async()=>{assert(results[scope].indexes>0);});
   const before=await snapshot(c,scope);
   if(scope==='operational')await opTests(c,app,config[scope]);else await simTests(app);
   assert.deepEqual(await snapshot(c,scope),before);
   await test(scope+' test mutations left no domain data changes',async()=>{assert.deepEqual(await snapshot(c,scope),before);});
  }finally{await app.end();await c.end();}
 }
 await test('cross-instance runtime credentials rejected in both directions',async()=>{await cross(config.operational,config.simulation);await cross(config.simulation,config.operational);});
 await test('typed Drizzle reads from both isolated schemas',async()=>{
  const a=createOperationalDatabase(config.operational),b=createSimulationDatabase(config.simulation);
  try{assert.equal((await a.db.select({id:operationalSchema.patients.patientId}).from(operationalSchema.patients)).length,24);
   assert.equal((await a.db.select().from(operationalSchema.recoveryEventReadModel)).length,2);
   assert.equal((await b.db.select().from(simulationSchema.experimentRuns)).length,2);
  }finally{await a.close();await b.close();}
 });
 if(restore)await test('clean-shutdown physical backup and isolated restore of both clusters',async()=>{
  const restored=endpoints(await restore());
  for(const scope of scopes){const c=await connect(restored[scope],true);try{const actual=await verify(c,scope);assert.deepEqual(actual,results[scope]);assert.deepEqual(await migrate(c,scope),[]);assert.equal(await seed(c,scope),false);}finally{await c.end();}}
 });
 console.log(JSON.stringify({passed:evidence.length,checks:evidence,results},null,2));
}

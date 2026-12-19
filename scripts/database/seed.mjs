import {readFile} from 'node:fs/promises';
import {hash,schemaOf} from './migrate.mjs';
export const fixtureName='slotshare-synthetic-2027-v1';
export const clock='2027-01-11T03:30:00.000Z';
export function id(key){
 const h=hash(fixtureName+':'+key);
 return h.slice(0,8)+'-'+h.slice(8,12)+'-5'+h.slice(13,16)+'-a'+h.slice(17,20)+'-'+h.slice(20,32);
}
export const policy={
 slotGridMinutes:5,bookingHorizonDays:30,maxOfferWindowMinutes:30,minResponseWindowMinutes:5,
 defaultNoticeMinutes:60,fairnessBandDays:7,waitingNormalizationDays:30,
 waitingWeight:0.6,preferenceWeight:0.4,doctorPreferencePoints:60,timePreferencePoints:40,
 doctorBufferBeforeMinutes:0,doctorBufferAfterMinutes:5,noShowGraceMinutes:15,selfCancellationCutoffMinutes:0,
 reminderMinutesBefore:[1440,120],unconfirmedReviewMinutesBefore:60
};
const at=(day,hour,minute=0)=>new Date(Date.UTC(2027,0,day,hour,minute)).toISOString();
const add=(ts,min)=>new Date(Date.parse(ts)+min*60000).toISOString();
const fixed=at(1,0);
const C=(i)=>id('clinic-'+i), S=(i)=>id('service-'+i), D=(i)=>id('doctor-'+i), P=(i)=>id('patient-'+i);
const A=(i)=>id('appt-'+i), U=(kind,i)=>id('unit-'+kind+'-'+i);
const W=(i)=>id('wait-'+i), G=(i)=>id('consent-'+i), O=(i)=>id('opp-'+i), R=(i)=>id('release-'+i), M=(i)=>id('matching-'+i);
const staff=id('account-reception'), admin=id('account-admin'), pv=id('policy-1');
const names=[['Cardiology','இதயவியல்'],['Neurology','நரம்பியல்'],['Dermatology','தோல் மருத்துவம்']];
// Only independently made synthetic names and addresses. Login deliberately disabled.
async function operational(insert){
 const account=async(key,role,locale,eo=false)=>insert('accounts',{account_id:id('account-'+key),email:key+'@slotshare.example.test',password_hash:'!SYNTHETIC_NO_LOGIN!',role,staff_locale:locale,active:false,created_at:fixed,evaluation_allowed:eo});
 await account('reception','RECEPTIONIST','en');await account('admin','HOSPITAL_ADMIN','ta');await account('system','SYSTEM_ADMIN','en',true);
 await insert('hospitals',{hospital_id:id('hospital'),name_en:'SlotShare Demonstration Hospital',name_ta:'ஸ்லாட்ஷேர் மாதிரி மருத்துவமனை',timezone_name:'Asia/Colombo'});
 for(let i=0;i<3;i++){
  const [en,ta]=names[i]; await insert('clinics',{clinic_id:C(i),hospital_id:id('hospital'),code:'DEMO-C'+i,name_en:en+' Clinic',name_ta:ta+' பிரிவு'});
  await insert('specialties',{specialty_id:id('specialty-'+i),clinic_id:C(i),code:'DEMO-S'+i,name_en:en,name_ta:ta});
  await insert('consultation_services',{service_id:S(i),specialty_id:id('specialty-'+i),code:'CONSULT',name_en:en+' consultation',name_ta:ta+' ஆலோசனை',duration_minutes:20,minimum_notice_minutes:60});
  await insert('capacity_units',{unit_id:U('room',i),kind:'ROOM',clinic_id:C(i),resource_type:'CONSULT_ROOM',label:'Demo Room '+(i+1)});
  await insert('service_resource_requirements',{service_id:S(i),resource_kind:'ROOM',resource_type:'CONSULT_ROOM',quantity:1,buffer_after_minutes:5});
  for(let j=0;j<5;j++)await insert('availability_rules',{rule_id:id('room-rule-'+i+'-'+j),unit_id:U('room',i),clinic_id:C(i),weekday:j+1,local_start:'08:00',local_end:'17:00',valid_from:'2027-01-01'});
 }
 for(let i=0;i<6;i++){
  await account('doctor-'+i,'DOCTOR',i%2?'ta':'en');
  await insert('doctors',{doctor_id:D(i),account_id:id('account-doctor-'+i),display_name:'Demo Specialist '+(i+1)});
  await insert('doctor_services',{doctor_id:D(i),service_id:S(i%3)});
  await insert('capacity_units',{unit_id:U('doctor',i),kind:'DOCTOR',doctor_id:D(i),label:'Demo Specialist '+(i+1)});
  for(let j=0;j<5;j++)await insert('availability_rules',{rule_id:id('doctor-rule-'+i+'-'+j),unit_id:U('doctor',i),clinic_id:C(i%3),weekday:j+1,local_start:'08:00',local_end:'17:00',valid_from:'2027-01-01'});
 }
 for(let i=0;i<24;i++){
  if(i%3!==0)await account('patient-'+i,'PATIENT',null);
  await insert('patients',{patient_id:P(i),account_id:i%3===0?null:id('account-patient-'+i),display_name:'Demo Patient '+String(i+1).padStart(2,'0'),contact_email:'patient-'+i+'@slotshare.example.test',effective_locale:i%2?'ta':'en',created_at:fixed});
  await insert('capacity_units',{unit_id:U('patient',i),kind:'PATIENT',patient_id:P(i)});
  await insert('patient_consent_events',{consent_event_id:G(i),patient_id:P(i),purpose:'WAITLIST_PARTICIPATION',granted:i!==23,recorded_by_account_id:staff,occurred_at:fixed});
 }
 await insert('policy_versions',{policy_version_id:pv,hospital_id:id('hospital'),version_no:1,config:policy,effective_at:fixed,created_by:admin,created_at:fixed});
 async function reserve(key,owner,patient,doctor,start,status,created=fixed,finalized=clock){
  for(const [kind,index] of [['patient',patient],['doctor',doctor],['room',doctor%3]]){
   const ends=add(start,kind==='patient'?20:25);
   await insert('reservations',{reservation_id:id('reserve-'+key+'-'+kind),unit_id:U(kind,index),...owner,starts_at:start,ends_at:ends,status,created_at:created,...(['RELEASED','CONSUMED'].includes(status)?{finalized_at:finalized}:{})});
  }
 }
 async function appointment(i,patient,doctor,start,status,reservationState,review=false,created=fixed){
  await insert('appointments',{appointment_id:A(i),patient_id:P(patient),service_id:S(doctor%3),doctor_id:D(doctor),policy_version_id:pv,starts_at:start,ends_at:add(start,20),status,review_required:review,review_reason_code:review?'DOCTOR_UNAVAILABLE':null,booked_by_account_id:staff,created_at:created,updated_at:status==='CANCELLED'?(i===0?clock:at(11,3)):status==='COMPLETED'?add(start,20):created});
  const eventAt=status==='CANCELLED'?(i===0?clock:at(11,3)):status==='COMPLETED'?add(start,20):created;
  const transitions=status==='COMPLETED'?['BOOKED','CHECKED_IN','IN_CONSULTATION','COMPLETED']:status==='CANCELLED'?['BOOKED','CANCELLED']:['BOOKED'];
  for(let j=0;j<transitions.length;j++)await insert('appointment_state_events',{state_event_id:id('state-'+i+'-'+j),appointment_id:A(i),from_state:j?transitions[j-1]:null,to_state:transitions[j],actor_account_id:staff,occurred_at:j?(status==='COMPLETED'?(j===1?add(start,-5):j===2?start:eventAt):eventAt):created,correlation_id:id('correlation-'+i)});
  await reserve('appt-'+i,{appointment_id:A(i)},patient,doctor,start,reservationState,created,eventAt);
 }
 await appointment(0,0,0,at(11,6),'CANCELLED','RELEASED');
 await appointment(1,1,1,at(11,7),'CANCELLED','RELEASED');
 await appointment(2,2,2,at(8,5),'COMPLETED','CONSUMED');
 await appointment(3,3,0,at(12,5),'BOOKED','BOOKED');
 await appointment(4,4,1,at(12,6),'BOOKED','BOOKED',true);
 await appointment(5,5,2,at(12,7),'BOOKED','BOOKED');
 // Patient 7 accepted the second release earlier than the fixture clock.
 await appointment(6,7,1,at(11,7),'BOOKED','BOOKED',false,at(11,3,5));
 await insert('availability_exceptions',{exception_id:id('exception-1'),unit_id:U('doctor',1),starts_at:at(12,5),ends_at:at(12,8),reason_code:'DOCTOR_UNAVAILABLE',state:'APPROVED',requested_by:staff,decided_by:admin,decision_at:clock,created_at:fixed});
 await insert('appointment_reviews',{review_id:id('review-1'),appointment_id:A(4),exception_id:id('exception-1'),reason_code:'DOCTOR_UNAVAILABLE',opened_at:clock});
 for(let i=6;i<23;i++){
  const service=i===7?1:i%3;
  await insert('waitlist_entries',{entry_id:W(i),patient_id:P(i),service_id:S(service),consent_event_id:G(i),preferred_doctor_id:D(service),allow_alternative_doctor:true,acceptable_from:at(11,4),acceptable_until:at(29,11),min_notice_minutes:60,registered_at:at(i===6||i===7?1:2+i%5,0),status:i===7?'FULFILLED':'ACTIVE'});
  await insert('waitlist_time_windows',{window_id:id('window-'+i),entry_id:W(i),kind:'ACCEPTABLE',starts_at:at(11,4),ends_at:at(29,11)});
 }
 for(const [i,patient,doctor,start,open] of [[0,6,0,at(11,6),true],[1,7,1,at(11,7),false]]){
  const releaseAt=open?clock:at(11,3);
  await insert('release_events',{release_event_id:R(i),appointment_id:A(i),reason_code:'CANCELLED',released_at:releaseAt,original_starts_at:start,original_ends_at:add(start,20),eligible_at_release:true,eligibility_reason_code:'ELIGIBLE',correlation_id:id('correlation-'+i)});
  for(const kind of ['doctor','room'])await insert('released_capacity',{release_event_id:R(i),unit_id:U(kind,doctor%3),starts_at:start,ends_at:add(start,25)});
  await insert('recovery_opportunities',{opportunity_id:O(i),release_event_id:R(i),policy_version_id:pv,status:open?'OFFER_ACTIVE':'CLOSED',opened_at:releaseAt,outcome:open?null:'WAITLIST_RECOVERED',closed_at:open?null:at(11,3,5),filled_at:open?null:at(11,3,5),filled_appointment_id:open?null:A(6)});
  await insert('matching_runs',{matching_run_id:M(i),opportunity_id:O(i),policy_version_id:pv,strategy:'FAIR',strategy_version:'1.0',decided_at:releaseAt});
  const candidates=Array.from({length:17},(_,j)=>j+6).filter(j=>(j===7?1:j%3)===doctor%3)
     .map(j=>({j,registered:at(j===6||j===7?1:2+j%5,0)}))
     .sort((a,b)=>a.registered.localeCompare(b.registered)||W(a.j).localeCompare(W(b.j)));
  for(const [rank,candidate] of candidates.entries()){
   const days=Math.floor((Date.parse(releaseAt)-Date.parse(candidate.registered))/86400000),waiting=100*days/30;
   await insert('matching_decisions',{matching_run_id:M(i),entry_id:W(candidate.j),eligible:true,reason_codes:[],priority_band:Math.floor(days/7),waiting_score:waiting,preference_score:100,total_score:0.6*waiting+40,rank_no:rank+1});
  }
  const offer=id('offer-'+i);
  await insert('offers',{offer_id:offer,opportunity_id:O(i),matching_run_id:M(i),entry_id:W(patient),patient_id:P(patient),doctor_id:D(doctor),service_id:S(doctor%3),starts_at:start,ends_at:add(start,20),created_at:releaseAt,expires_at:add(releaseAt,30),status:open?'ACTIVE':'ACCEPTED',resolved_at:open?null:at(11,3,5),accepted_appointment_id:open?null:A(6),response_actor_id:open?null:id('account-patient-7')});
  await reserve('offer-'+i,{offer_id:offer},patient,doctor,start,open?'HELD':'RELEASED',releaseAt,open?clock:at(11,3,5));
  if(open)await insert('patient_consent_events',{consent_event_id:id('offer-consent-0'),patient_id:P(patient),purpose:'STAFF_ASSISTED_OFFER_RESPONSE',granted:true,recorded_by_account_id:staff,occurred_at:clock,offer_id:offer,evidence_ref:'DEMO:OFFER-0'});
  const event=id('outbox-'+i);
  await insert('outbox_events',{event_id:event,event_type:'OFFER_CREATED',logical_key:'fixture:offer:'+i,aggregate_id:offer,payload:{offerId:offer,synthetic:true},correlation_id:id('correlation-'+i),created_at:releaseAt,next_attempt_at:releaseAt,published_at:releaseAt});
  await insert('consumer_receipts',{consumer_name:'fixture-notification',event_id:event,processed_at:releaseAt});
  await insert('notifications',{notification_id:id('notice-'+i),event_id:event,patient_id:P(patient),channel:'IN_APP',template_key:'offer.created',template_version:'1.0',resolved_locale:patient%2?'ta':'en',subject:patient%2?'மாதிரி நேர ஒதுக்கீடு':'Demo appointment offer',body:patient%2?'இது ஒரு மாதிரி அறிவிப்பு.':'This is a synthetic offer notification.',status:'SENT',created_at:releaseAt});
  await insert('notification_attempts',{attempt_id:id('attempt-'+i),notification_id:id('notice-'+i),attempt_no:1,attempted_at:releaseAt,result_code:'SYNTHETIC_IN_APP_ONLY'});
 }
 await insert('audit_events',{audit_id:id('audit-1'),actor_account_id:admin,action_code:'DEMO_SEED',entity_type:'HOSPITAL',entity_id:id('hospital'),correlation_id:id('audit-correlation'),detail:{synthetic:true},occurred_at:clock});
 await insert('localization_diagnostics',{diagnostic_id:id('locale-1'),translation_key:'demo.optional',requested_locale:'ta',module_code:'DEMO',result_code:'FALLBACK_EN',occurred_at:clock});
}
async function simulation(insert){
 const config={synthetic:true,patients:24,clinics:3,doctors:6,scenarioClock:clock};
 const synthetic={arrivals:Array.from({length:24},(_,i)=>({reference:'SIM-P'+i,service:'SIM-S'+i%3,arrivalOffsetMinutes:i*13})),releaseEvents:[{reference:'SIM-R0',service:'SIM-S0',offsetMinutes:150},{reference:'SIM-R1',service:'SIM-S1',offsetMinutes:210}]};
 await insert('scenarios',{scenario_id:id('sim-scenario'),name:'Paired synthetic cancellation scenario',seed:'31042',generator_version:'1.0',configuration:config,input_digest:hash(JSON.stringify(synthetic)),synthetic_input:synthetic,created_at:clock});
 await insert('experiments',{experiment_id:id('sim-experiment'),scenario_id:id('sim-scenario'),policy_snapshot:policy,policy_digest:hash(JSON.stringify(policy)),created_at:clock,evaluation_operator_ref:'DEMO-EVALUATOR'});
 for(const strategy of ['FIFO','FAIR'])await insert('experiment_runs',{run_id:id('sim-run-'+strategy),experiment_id:id('sim-experiment'),strategy,strategy_version:'1.0',repetition_no:1,simulated_seed:'31042',status:'PENDING'});
}
export async function seed(client,scope){
 const schema=schemaOf(scope);
 const checksum=hash(await readFile(new URL('./seed.mjs',import.meta.url)));
 await client.query('BEGIN');
 try{
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended('slotshare:migrate',0))");
  const {rows}=await client.query('SELECT name,checksum FROM slotshare_meta.seed_runs');
  if(rows.length){if(rows.length!==1||rows[0].name!==fixtureName||rows[0].checksum!==checksum)throw Error('Seed history mismatch; do not overwrite existing data');await client.query('COMMIT');return false;}
  const {rows:tables}=await client.query('SELECT tablename FROM pg_tables WHERE schemaname=$1',[schema]);
  if(!tables.length)throw Error('Migrate first');
  for(const {tablename} of tables){const {rows:[r]}=await client.query('SELECT EXISTS(SELECT 1 FROM "'+schema+'"."'+tablename+'" LIMIT 1) AS occupied');if(r.occupied)throw Error('Seed requires empty domain: '+tablename);}
  // Reset identity only on the verified empty, unseeded synthetic database.
  // A failed seed can consume sequence values; a retry must reproduce the same fixture.
  if(scope==='operational')await client.query('ALTER SEQUENCE slotshare.patient_consent_events_consent_order_seq RESTART WITH 1');
  const insert=async(table,obj)=>{
   const cols=Object.keys(obj),values=Object.values(obj).map(x=>x!==null&&typeof x==='object'?JSON.stringify(x):x);
   // Only internal fixture functions supply identifiers, never request or third-party data.
   await client.query('INSERT INTO "'+schema+'"."'+table+'" ('+cols.map(c=>'"'+c+'"').join(',')+') VALUES ('+cols.map((_,i)=>'$'+(i+1)).join(',')+')',values);
  };
  await (scope==='operational'?operational:simulation)(insert);
  await client.query('INSERT INTO slotshare_meta.seed_runs(name,checksum) VALUES($1,$2)',[fixtureName,checksum]);
  await client.query('COMMIT');return true;
 }catch(e){await client.query('ROLLBACK');throw e;}
}

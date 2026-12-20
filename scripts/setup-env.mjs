import { randomBytes } from 'node:crypto';
import { openSync, writeFileSync, closeSync } from 'node:fs';
const secret = () => randomBytes(24).toString('hex');
const opAdmin=secret(),simAdmin=secret(),op=secret(),sim=secret();
const values = [
  ['OP_ADMIN_PASSWORD',opAdmin],['SIM_ADMIN_PASSWORD',simAdmin],
  ['OP_APP_PASSWORD',op],['SIM_APP_PASSWORD',sim],
  ['OP_DATABASE_URL','postgresql://slotshare_op_app:'+op+'@127.0.0.1:55432/slotshare_operational'],
  ['SIM_DATABASE_URL','postgresql://slotshare_sim_app:'+sim+'@127.0.0.1:55433/slotshare_simulation']
];
let file;
try { file=openSync(new URL('../.env',import.meta.url),'wx',0o600); }
catch(e) { if (e.code==='EEXIST') { console.log('Local .env already exists; left unchanged.'); process.exit(0); } throw e; }
try { writeFileSync(file,values.map(([k,v])=>k+'='+v).join('\n')+'\n'); } finally {closeSync(file);}
console.log('Created private local .env. Credentials were not printed.');

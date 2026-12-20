import {migrate,runBoth} from './database/migrate.mjs';
try {await runBoth(async(c,scope)=>{const files=await migrate(c,scope);console.log(scope+': '+(files.join(', ')||'already current'));});}
catch(e){console.error('Migration failed: '+(e.code??e.message));process.exitCode=1;}

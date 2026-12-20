import {runBoth} from './database/migrate.mjs';
import {verify} from './database/verify.mjs';
try{await runBoth(async(c,scope)=>console.log(JSON.stringify({scope,...await verify(c,scope)},null,2)));}
catch(e){console.error('Database verification failed: '+(e.code??e.message));process.exitCode=1;}

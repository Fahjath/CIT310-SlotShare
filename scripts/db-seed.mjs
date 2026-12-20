import {runBoth} from './database/migrate.mjs';
import {seed} from './database/seed.mjs';
try{await runBoth(async(c,scope)=>console.log(scope+': '+(await seed(c,scope)?'synthetic fixture created':'seed already applied')));}
catch(e){console.error('Seed failed: '+(e.code??e.message));process.exitCode=1;}

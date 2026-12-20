import {integration} from './database/integration.mjs';
try{if(!process.argv.includes('--disposable-fixture-db'))throw Error('Requires explicit disposable fixture database flag');await integration(process.env);}catch(e){console.error('Database integration failed: '+(e.code??e.message));process.exitCode=1;}

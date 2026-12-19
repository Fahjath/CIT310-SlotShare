import {nativeClusters} from './database/native.mjs';
import {integration} from './database/integration.mjs';
try{await nativeClusters(integration);}catch(e){console.error(e.stack);process.exitCode=1;}

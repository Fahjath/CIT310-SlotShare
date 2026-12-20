import {nativeClusters} from './database/native.mjs';
import {runBoth,migrate} from './database/migrate.mjs';
import {generateSchema} from './database/generate-schema.mjs';
await nativeClusters(async env=>{await runBoth(async(c,scope)=>{await migrate(c,scope);console.log(scope,await generateSchema(c,scope,true));},env);});

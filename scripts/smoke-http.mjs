import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
const server=createServer();
server.listen(0,'127.0.0.1');await once(server,'listening');const port=server.address().port;
await new Promise(resolve=>server.close(resolve));
const child=spawn(process.execPath,['apps/api/dist/main.js'],{env:{...process.env,API_PORT:String(port)},stdio:['ignore','pipe','pipe']});
let output='';child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>output+=x);
try {
  const base='http://127.0.0.1:'+port;
  let response;
  for(let i=0;i<60;i++){
    try{response=await fetch(base+'/api/v1/health/live',{signal:AbortSignal.timeout(500)});break;}catch{await new Promise(r=>setTimeout(r,100));}
  }
  assert.equal(response?.status,200,output);
  assert.deepEqual(await response.json(),{status:'OK'});
  assert.equal(response.headers.get('cache-control'),'no-store');
  const missing=await fetch(base+'/api/v1/me');
  assert.equal(missing.status,404);
  const unsupported=await fetch(base+'/api/v1/health/live',{method:'POST'});
  assert.equal(unsupported.status,404);
  console.log('PASS real NestJS HTTP liveness, cache-control, unimplemented protected route and unsupported method rejection.');
} finally {
  child.kill('SIGTERM');
  if(child.exitCode===null)await Promise.race([once(child,'exit'),new Promise(r=>setTimeout(r,2000))]);
  if(child.exitCode===null) child.kill('SIGKILL');
}

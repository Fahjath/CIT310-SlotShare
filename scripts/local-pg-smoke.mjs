/* Optional Linux/macOS non-Docker test: provide trusted compatible PostgreSQL 18 bin directory.
 * Starts two temporary local clusters and removes their data, never touches Docker or existing DBs.
 * No migration or pg-boss schema applied. */
import {mkdtemp,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {spawnSync} from 'node:child_process';
import pg from 'pg';
const {Client}=pg;
const bin=process.env.PG_BIN_DIR;
if(!bin || process.getuid?.()===0) throw Error('Run as non-root with PG_BIN_DIR pointing to PostgreSQL 18 executable directory');
const root=await mkdtemp(join(tmpdir(),'slotshare-pg-dev-'));
const clusters=[];
const secret=()=>randomBytes(24).toString('hex');
async function freePort() {
 const server=createServer();server.listen(0,'127.0.0.1');await once(server,'listening'); const port=server.address().port;
 await new Promise(r=>server.close(r));return port;
}
const run=(cmd,args)=>execFileSync(join(bin,cmd),args,{stdio:'pipe',timeout:30000});
async function createCluster(prefix,database) {
 const dir=join(root,prefix),sock=join(root,prefix+'-socket');await mkdir(sock);
 const pwfile=join(root,prefix+'-password'),adminPassword=secret(),appPassword=secret();
 const admin='slotshare_'+prefix+'_admin',runtime='slotshare_'+prefix+'_app';
 await writeFile(pwfile,adminPassword+'\n',{mode:0o600});
 let port=await freePort();while(clusters.some(c=>c.port===port))port=await freePort();
 run('initdb',['-D',dir,'-U',admin,'--pwfile',pwfile,'--encoding=UTF8','--locale=C','--auth-host=scram-sha-256','--auth-local=scram-sha-256']);
 await rm(pwfile);
 run('pg_ctl',['-D',dir,'-l',join(root,prefix+'.log'),'-o',`-h 127.0.0.1 -p ${port} -c unix_socket_directories=`,'-w','start']);
 clusters.push({dir,port});
 const client=new Client({host:'127.0.0.1',port,user:admin,password:adminPassword,database:'postgres'});
 await client.connect();
 try {
  // These identifiers are fixed constants; passwords are generated hex only. No patient or external input.
  await client.query('CREATE ROLE '+runtime+" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION PASSWORD '"+appPassword+"'");
  await client.query('CREATE DATABASE '+database);
  await client.query('REVOKE CONNECT ON DATABASE '+database+' FROM PUBLIC');
  await client.query('GRANT CONNECT ON DATABASE '+database+' TO '+runtime);
 } finally {await client.end();}
 return 'postgresql://'+runtime+':'+appPassword+'@127.0.0.1:'+port+'/'+database;
}
try {
 const version=run('postgres',['--version']).toString().trim();
 if(!/PostgreSQL\) 18\./.test(version))throw Error('Expected PostgreSQL 18');
 console.log('Temporary native server: '+version);
 const OP_DATABASE_URL=await createCluster('op','slotshare_operational');
 const SIM_DATABASE_URL=await createCluster('sim','slotshare_simulation');
 const result=spawnSync(process.execPath,['scripts/db-smoke.mjs'],{env:{...process.env,OP_DATABASE_URL,SIM_DATABASE_URL},stdio:'inherit',timeout:30000});
 if(result.status!==0) throw Error('Isolated DB smoke failed');
} catch(error) {console.error('Native PostgreSQL smoke failed: '+(error.code??'setup/probe error'));process.exitCode=1;}
finally {
 for(const {dir} of clusters.reverse()) {
  try {run('pg_ctl',['-D',dir,'-m','fast','-w','stop']);} catch{console.error('Temporary cluster stop failed; manual cleanup required: '+dir);process.exitCode=1;}
 }
 if(!process.exitCode)await rm(root,{recursive:true,force:true}); else console.log('Temporary diagnostics retained (private scratch, do not distribute).');
}

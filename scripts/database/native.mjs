import {mkdtemp,writeFile,rm,mkdir,cp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import pg from 'pg';
const {Client}=pg;
const bin=process.env.PG_BIN_DIR;
const secret=()=>randomBytes(24).toString('hex');
export async function nativeClusters(task) {
 if(!bin||process.getuid?.()===0)throw Error('Use a trusted PostgreSQL 18 executable directory as PG_BIN_DIR; run non-root');
 const root=await mkdtemp(join(tmpdir(),'slotshare-db-test-')), clusters=[];
 const run=(cmd,args)=>execFileSync(join(bin,cmd),args,{stdio:'pipe',timeout:40000});
 async function freePort(){const s=createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const port=s.address().port;await new Promise(r=>s.close(r));return port;}
 async function start(dir,label,port){run('pg_ctl',['-D',dir,'-l',join(root,label+'.log'),'-o',`-h 127.0.0.1 -p ${port} -c unix_socket_directories=`,'-w','start']);const obj={dir,port,running:true};clusters.push(obj);return obj;}
 function stop(cluster){if(cluster.running){run('pg_ctl',['-D',cluster.dir,'-m','fast','-w','stop']);cluster.running=false;}}
 async function create(prefix,database){
  const dir=join(root,prefix),pwfile=join(root,prefix+'-password');
  const adminPassword=secret(),appPassword=secret(),admin='slotshare_'+prefix+'_admin',runtime='slotshare_'+prefix+'_app';
  await mkdir(dir);await writeFile(pwfile,adminPassword+'\n',{mode:0o600});
  run('initdb',['-D',dir,'-U',admin,'--pwfile',pwfile,'--encoding=UTF8','--locale=C','--auth-host=scram-sha-256','--auth-local=scram-sha-256']);await rm(pwfile);
  const cluster=await start(dir,prefix,await freePort());
  const c=new Client({host:'127.0.0.1',port:cluster.port,user:admin,password:adminPassword,database:'postgres'});await c.connect();
  try{await c.query('CREATE ROLE '+runtime+" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION PASSWORD '"+appPassword+"'");
   await c.query('CREATE DATABASE '+database);await c.query('REVOKE CONNECT ON DATABASE '+database+' FROM PUBLIC');await c.query('GRANT CONNECT ON DATABASE '+database+' TO '+runtime);
  }finally{await c.end();}
  return {...cluster,cluster,prefix,database,adminPassword,appPassword,runtime};
 }
 const envFor=(op,sim)=>({OP_ADMIN_PASSWORD:op.adminPassword,SIM_ADMIN_PASSWORD:sim.adminPassword,OP_DATABASE_URL:`postgresql://${op.runtime}:${op.appPassword}@127.0.0.1:${op.port}/${op.database}`,SIM_DATABASE_URL:`postgresql://${sim.runtime}:${sim.appPassword}@127.0.0.1:${sim.port}/${sim.database}`});
 let cleanupFailure=false;
 try{
  const version=run('postgres',['--version']).toString().trim();if(!/PostgreSQL\) 18\./.test(version))throw Error('Expected PostgreSQL 18');
  console.log('Native '+version);
  const op=await create('op','slotshare_operational'),sim=await create('sim','slotshare_simulation');
  async function coldRestore(){
   for(const db of [op,sim])stop(db.cluster);
   const restored=[];
   for(const db of [op,sim]){
    const dest=join(root,db.prefix+'-restored');await cp(db.dir,dest,{recursive:true,preserveTimestamps:true});
    const cluster=await start(dest,db.prefix+'-restored',await freePort());restored.push({...db,port:cluster.port});
   }
   return envFor(...restored);
  }
  await task(envFor(op,sim),coldRestore);
 }finally{
  for(const cluster of clusters.reverse()){try{stop(cluster);}catch{cleanupFailure=true;}}
  if(!cleanupFailure)await rm(root,{recursive:true,force:true});else console.error('Temporary PostgreSQL cleanup failed; inspect private temp directory');
 }
 if(cleanupFailure)throw Error('Temporary database cleanup failed');
}

import { describe,it,expect } from 'vitest';
import { parseApiConfig,parseDatabaseConfig } from '../src/index';
const local = {OP_DATABASE_URL:'postgresql://slotshare_op_app:syntheticA@127.0.0.1:55432/slotshare_operational',SIM_DATABASE_URL:'postgresql://slotshare_sim_app:syntheticB@127.0.0.1:55433/slotshare_simulation'};
describe('development configuration',()=>{
 it('binds API locally',()=>expect(parseApiConfig({})).toEqual({port:3000,host:'127.0.0.1'}));
 it('rejects invalid ports',()=>{ for (const API_PORT of ['0','65536','x','2.5','-1']) expect(()=>parseApiConfig({API_PORT})).toThrow(); });
 it('requires both connections',()=>expect(()=>parseDatabaseConfig({OP_DATABASE_URL:local.OP_DATABASE_URL})).toThrow());
 it('accepts isolated expected endpoints',()=>expect(parseDatabaseConfig(local).simulation.database).toBe('slotshare_simulation'));
 it('rejects reused server port',()=>expect(()=>parseDatabaseConfig({...local,SIM_DATABASE_URL:local.SIM_DATABASE_URL.replace('55433','55432')})).toThrow());
 it('rejects a swapped database name',()=>expect(()=>parseDatabaseConfig({...local,SIM_DATABASE_URL:local.SIM_DATABASE_URL.replace('slotshare_simulation','slotshare_operational')})).toThrow());
 it('rejects reused credentials',()=>expect(()=>parseDatabaseConfig({...local,SIM_DATABASE_URL:local.SIM_DATABASE_URL.replace('syntheticB','syntheticA')})).toThrow());
 it('rejects external DB host',()=>expect(()=>parseDatabaseConfig({...local,SIM_DATABASE_URL:local.SIM_DATABASE_URL.replace('127.0.0.1','remote.example.test')})).toThrow());
});

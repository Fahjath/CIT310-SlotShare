import { describe,it,expect } from 'vitest';
import { prepareOperationalWorker, prepareEvaluationWorker } from '../src/index';
import { parseDatabaseConfig } from '@slotshare/config';
const {operational,simulation}=parseDatabaseConfig({OP_DATABASE_URL:'postgresql://slotshare_op_app:syntheticA@localhost:55432/slotshare_operational',SIM_DATABASE_URL:'postgresql://slotshare_sim_app:syntheticB@localhost:55433/slotshare_simulation'});
describe('worker factory boundary (no queue start)',()=>{
 it('prepares separate inactive queue clients',()=>{ expect(prepareOperationalWorker(operational)).toBeTruthy(); expect(prepareEvaluationWorker(simulation)).toBeTruthy(); });
 it('rejects swapped worker database',()=>{expect(()=>prepareOperationalWorker(simulation)).toThrow();expect(()=>prepareEvaluationWorker(operational)).toThrow();});
});

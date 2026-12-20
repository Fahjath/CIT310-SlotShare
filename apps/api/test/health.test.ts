import { describe,it,expect } from 'vitest';
import { HealthController } from '../src/health.controller';
describe('liveness controller',()=>{
 it('returns only the approved health status',()=>expect(new HealthController().live()).toEqual({status:'OK'}));
});

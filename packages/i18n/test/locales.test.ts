import { describe,it,expect } from 'vitest';
import { en,ta } from '../src/index';
describe('locale resources',()=>{
 it('has matching required translation keys',()=>expect(Object.keys(en).sort()).toEqual(Object.keys(ta).sort()));
 it('has no blank translations',()=>expect([...Object.values(en),...Object.values(ta)].every(x=>x.trim().length>0)).toBe(true));
});

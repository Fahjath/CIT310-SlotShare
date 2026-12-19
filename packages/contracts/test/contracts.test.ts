import { describe, expect, it } from 'vitest';
import { isHealth, ROLE_CODES, LIVE_PATH, isLocale } from '../src/index';
describe('contract foundation', () => {
  it('uses approved URL', () => expect(LIVE_PATH).toBe('/api/v1/health/live'));
  it('accepts minimal statuses', () => { for (const status of ['OK','DEGRADED','UNAVAILABLE']) expect(isHealth({status})).toBe(true); });
  it('rejects exposed details or malformed data', () => { for (const v of [{status:'OK',password:'no'}, {status:'healthy'}, null, [], {}]) expect(isHealth(v)).toBe(false); });
  it('keeps five production roles', () => { expect(ROLE_CODES).toHaveLength(5); expect(ROLE_CODES).not.toContain('EO'); });
  it('accepts only approved locales', () => { expect(isLocale('en')).toBe(true); expect(isLocale('ta')).toBe(true); expect(isLocale('si')).toBe(false); });
});

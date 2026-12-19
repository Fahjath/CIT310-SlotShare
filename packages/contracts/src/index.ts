// Approved contract v1.1.0; Step 4.1 implements only the public liveness operation.
export const API_PREFIX = '/api/v1';
export const LIVE_PATH = API_PREFIX + '/health/live';
export const SUPPORTED_LOCALES = ['en', 'ta'] as const;
export type Locale = typeof SUPPORTED_LOCALES[number];
export const ROLE_CODES = ['PATIENT', 'RECEPTIONIST', 'DOCTOR', 'HOSPITAL_ADMIN', 'SYSTEM_ADMIN'] as const;
export type Role = typeof ROLE_CODES[number];
export type Health = { status: 'OK' | 'DEGRADED' | 'UNAVAILABLE' };
export function isHealth(value: unknown): value is Health {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).length === 1 &&
    (record.status === 'OK' || record.status === 'DEGRADED' || record.status === 'UNAVAILABLE');
}
export function isLocale(value: unknown): value is Locale { return value === 'en' || value === 'ta'; }

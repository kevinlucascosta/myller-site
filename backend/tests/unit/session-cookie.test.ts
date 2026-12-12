import { describe, expect, it } from 'vitest';
import { env } from '../../src/config/env.js';
import { clearAdminSessionCookie, setAdminSessionCookie } from '../../src/shared/security/session.js';

function mockRes() {
  const headers: Record<string, string> = {};
  return {
    setHeader: (k: string, v: string) => { headers[k.toLowerCase()] = v; },
    headers,
  } as any;
}

describe('session cookie', () => {
  it('sets HttpOnly cookie and omits Secure outside production', () => {
    const original = env.isProduction;
    (env as any).isProduction = false;
    const res = mockRes();
    setAdminSessionCookie(res, 'token123');
    expect(res.headers['set-cookie']).toContain('HttpOnly');
    expect(res.headers['set-cookie']).toContain('SameSite=Lax');
    expect(res.headers['set-cookie']).not.toContain('Secure');
    (env as any).isProduction = original;
  });

  it('sets Secure cookie in production', () => {
    const original = env.isProduction;
    (env as any).isProduction = true;
    const res = mockRes();
    setAdminSessionCookie(res, 'token123');
    expect(res.headers['set-cookie']).toContain('Secure');
    expect(res.headers['set-cookie']).toContain('HttpOnly');
    const out = mockRes();
    clearAdminSessionCookie(out);
    expect(out.headers['set-cookie']).toContain('Max-Age=0');
    expect(out.headers['set-cookie']).toContain('Secure');
    (env as any).isProduction = original;
  });
});

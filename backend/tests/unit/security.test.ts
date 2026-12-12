import { describe, expect, it } from 'vitest';
import { hashPassword, isValidEmail, normalizeEmail, validatePasswordStrength, verifyPassword } from '../../src/shared/security/password.js';

describe('password/security utils', () => {
  it('normalizes email', () => {
    expect(normalizeEmail('  ADMIN@Myller.COM  ')).toBe('admin@myller.com');
  });

  it('validates email format', () => {
    expect(isValidEmail('admin@myller.com')).toBe(true);
    expect(isValidEmail('invalid')).toBe(false);
  });

  it('validates password strength', () => {
    expect(validatePasswordStrength('Short1')).toContain('12');
    expect(validatePasswordStrength('somenteletrasMINUSCULAS')).toContain('uppercase');
    expect(validatePasswordStrength('Senha12345678')).toBeNull();
  });

  it('hashes and verifies password', () => {
    const hash = hashPassword('Senha12345678');
    expect(hash).toMatch(/^scrypt\$/);
    expect(hash).not.toContain('Senha12345678');
    expect(verifyPassword('Senha12345678', hash)).toBe(true);
    expect(verifyPassword('SenhaErrada999', hash)).toBe(false);
  });
});


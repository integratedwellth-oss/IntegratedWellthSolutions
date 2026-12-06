import { describe, it, expect } from 'vitest';
import { sanitizeInput } from '../services/geminiService';

describe('services/geminiService.sanitizeInput', () => {
  it('strips angle brackets before sending to the AI', () => {
    expect(sanitizeInput('<script>alert(1)</script>')).toBe('scriptalert(1)/script');
  });

  it('removes control characters', () => {
    expect(sanitizeInput('abc\u0000def')).toBe('abcdef');
  });

  it('enforces a maximum length of 2000 characters', () => {
    expect(sanitizeInput('b'.repeat(2500)).length).toBe(2000);
  });
});

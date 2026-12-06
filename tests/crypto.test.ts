import { describe, it, expect, beforeAll, afterAll } from 'vitest';

describe('functions/src/crypto', () => {
  let encryptField: typeof import('../functions/src/crypto')['encryptField'];
  let decryptField: typeof import('../functions/src/crypto')['decryptField'];
  let encryptDocumentFields: typeof import('../functions/src/crypto')['encryptDocumentFields'];
  let decryptDocumentFields: typeof import('../functions/src/crypto')['decryptDocumentFields'];

  const KEY = 'test-field-encryption-key-0123456789abcdef';

  beforeAll(async () => {
    process.env.FIELD_ENCRYPTION_KEY = KEY;
    const mod = await import('../functions/src/crypto');
    encryptField = mod.encryptField;
    decryptField = mod.decryptField;
    encryptDocumentFields = mod.encryptDocumentFields;
    decryptDocumentFields = mod.decryptDocumentFields;
  });

  afterAll(() => {
    delete process.env.FIELD_ENCRYPTION_KEY;
  });

  it('round-trips plaintext through AES-256-GCM encryption', async () => {
    const ciphertext = await encryptField('confidential financial data');
    expect(ciphertext).not.toBe('confidential financial data');
    expect(ciphertext).not.toContain('confidential');
    expect(await decryptField(ciphertext)).toBe('confidential financial data');
  });

  it('encrypts fields and marks the document for encrypted fields', async () => {
    const doc = encryptDocumentFields(
      { clientName: 'Acme', taxNumber: 'P12345678', amount: '1000' },
      ['taxNumber', 'amount'],
    );
    expect((doc as Record<string, unknown>).__encrypted).toBe(true);
    expect((doc as Record<string, unknown>).__encryptedFields).toEqual(['taxNumber', 'amount']);
    expect((doc as Record<string, unknown>).taxNumber).not.toBe('P12345678');

    const decrypted = decryptDocumentFields(doc as Record<string, unknown>, ['taxNumber', 'amount']);
    expect((decrypted as Record<string, unknown>).taxNumber).toBe('P12345678');
    expect((decrypted as Record<string, unknown>).amount).toBe('1000');
  });
});

/**
 * Email identity helpers.
 *
 * Registration documents are keyed by a deterministic hash of the
 * normalised email address, so the same email can never create a second
 * document: the first write creates it, a retry hits the existing document
 * and is rejected by the Firestore rules (update/delete are denied).
 */

export const normalizeEmail = (email: string): string =>
  email.trim().toLowerCase();

/** SHA-256 hex of the normalised email, used as the Firestore document ID. */
export const emailRegistrationKey = async (email: string): Promise<string> => {
  const data = new TextEncoder().encode(normalizeEmail(email));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
};

/** True when a Firestore write failed because the email already registered. */
export const isDuplicateRegistrationError = (err: any): boolean =>
  err?.code === 'permission-denied';

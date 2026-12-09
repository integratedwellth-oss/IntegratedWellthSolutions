import { getFirebaseAuth } from '../firebaseConfig';
import { signInAnonymously } from 'firebase/auth';

/**
 * Guarantees a signed-in Firebase user so Firestore rules that require
 * `request.auth != null` accept public form submissions.
 *
 * If a visitor is already signed in (e.g. an admin) nothing changes;
 * otherwise an anonymous session is created. Requires "Anonymous"
 * sign-in to be enabled in the Firebase console.
 */
export const ensureAnonymousUser = async (): Promise<string | null> => {
  const auth = getFirebaseAuth();
  if (!auth) return null;
  if (auth.currentUser) return auth.currentUser.uid;

  try {
    const cred = await signInAnonymously(auth);
    return cred.user.uid;
  } catch (err) {
    console.error('[IWS] Anonymous sign-in failed (is the Anonymous provider enabled?):', err);
    return null;
  }
};

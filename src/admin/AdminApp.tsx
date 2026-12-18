import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import {
  AlertTriangle,
  ArrowLeft,
  Lock,
  LogOut,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getFirebaseAuth, getFirebaseFunctions, isFirebaseEnabled } from '../../firebaseConfig';
import { getCmsAdminApi } from '../cms/adminApi';
import { isLocalDemoMode, setLocalDemoMode } from '../cms/localAdapter';
import { AdminStudio } from './AdminStudio';
import { AdminButton } from './ui';

/** Bootstrap admin emails — the server enforces the same list + custom claim. */
const BOOTSTRAP_ADMIN_EMAILS = [
  'enquiries@integratedwellth.co.za',
  'marcia@integratedwellth.co.za',
];

const INPUT_CLASS =
  'w-full rounded-2xl border border-brand-900/15 bg-white px-4 py-3 text-sm font-medium text-brand-900 placeholder:text-brand-900/30 outline-none transition-all focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/30';

function signInErrorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code || '';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'Incorrect email or password.';
  }
  if (code.includes('too-many-requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
    return '';
  }
  if (code.includes('popup-blocked')) {
    return 'Your browser blocked the sign-in popup. Allow popups or use email and password.';
  }
  if (code.includes('operation-not-allowed')) {
    return 'That sign-in method is not enabled for this project. Use email and password instead.';
  }
  if (code.includes('network-request-failed')) {
    return 'Network error. Check your connection and try again.';
  }
  if (error instanceof Error && error.message) {
    return error.message.replace(/^Firebase:\s*/i, '').replace(/\s*\(auth\/[^)]+\)\.?$/i, '');
  }
  return 'Sign-in failed. Please try again.';
}

function goToPublicSite(): void {
  window.location.assign('/');
}

export const AdminApp: React.FC = () => {
  const firebaseAvailable = isFirebaseEnabled();
  const [localMode, setLocalMode] = useState<boolean>(() => isLocalDemoMode() || !firebaseAvailable);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [accessError, setAccessError] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);

  const api = useMemo(() => getCmsAdminApi(), [localMode]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'IWS Studio — Content Management';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const verifyAdmin = useCallback(async (account: User) => {
    setCheckingAdmin(true);
    setAccessError('');
    const accountEmail = (account.email || '').toLowerCase().trim();
    const functions = getFirebaseFunctions();
    if (functions) {
      try {
        const callable = httpsCallable(functions as never, 'getMyClaims');
        const result = await callable({});
        const payload = result.data as { admin?: boolean } | { data?: { admin?: boolean } };
        const admin = 'data' in payload && payload.data ? payload.data.admin : (payload as { admin?: boolean }).admin;
        if (admin === true) {
          setIsAdmin(true);
          setAccessError('');
          setCheckingAdmin(false);
          return;
        }
        setIsAdmin(false);
        setAccessError(
          `The account ${accountEmail || account.uid} does not have admin access. Ask an administrator to grant the admin role.`
        );
        setCheckingAdmin(false);
        return;
      } catch (error) {
        // If the callable is unreachable (e.g. cold deploy), fall back to the
        // bootstrap email allow-list; every CMS callable still enforces admin server-side.
        console.warn('[cms] getMyClaims check failed, falling back to email allow-list.', error);
      }
    }
    if (accountEmail && BOOTSTRAP_ADMIN_EMAILS.includes(accountEmail)) {
      setIsAdmin(true);
      setAccessError('');
    } else {
      setIsAdmin(false);
      setAccessError(
        `The account ${accountEmail || account.uid} does not have admin access. Ask an administrator to grant the admin role.`
      );
    }
    setCheckingAdmin(false);
  }, []);

  useEffect(() => {
    if (localMode) return;
    const auth = getFirebaseAuth();
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (nextUser: User | null) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void verifyAdmin(nextUser);
      } else {
        setIsAdmin(false);
        setAccessError('');
        setCheckingAdmin(false);
      }
    });
    return unsubscribe;
  }, [localMode, verifyAdmin]);

  const enterDemoMode = () => {
    setLocalDemoMode(true);
    setLocalMode(true);
  };

  const exitDemoMode = () => {
    setLocalDemoMode(false);
    window.location.reload();
  };

  const handleEmailSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setFormError('');
    if (!email.trim() || !password) {
      setFormError('Enter your admin email and password.');
      return;
    }
    const auth = getFirebaseAuth();
    if (!auth) {
      setFormError('Firebase Auth is not available in this environment.');
      return;
    }
    setBusy('email');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword('');
    } catch (error) {
      setFormError(signInErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const handleGoogleSignIn = async () => {
    if (busy) return;
    setFormError('');
    const auth = getFirebaseAuth();
    if (!auth) {
      setFormError('Firebase Auth is not available in this environment.');
      return;
    }
    setBusy('google');
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      setFormError(signInErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const handleSignOut = async () => {
    const auth = getFirebaseAuth();
    if (auth) {
      try {
        await signOut(auth);
      } catch (error) {
        console.warn('[cms] sign out failed', error);
      }
    }
    setUser(null);
    setIsAdmin(false);
    setAccessError('');
    setPassword('');
  };

  /* ---------------- Local demo mode ---------------- */
  if (localMode) {
    return (
      <AdminStudio
        api={api}
        userLabel="Local demo editor"
        isLocal
        firebaseAvailable={firebaseAvailable}
        onExitDemo={firebaseAvailable ? exitDemoMode : undefined}
        onOpenSite={goToPublicSite}
      />
    );
  }

  /* ---------------- Live auth gate ---------------- */
  const shell = (content: React.ReactNode) => (
    <div className="min-h-screen bg-brand-900 relative overflow-hidden font-sans flex flex-col">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-brand-gold/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-emerald-400/10 blur-3xl" />
      </div>
      <header className="relative z-10 px-6 py-5 flex items-center justify-between max-w-7xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-gold flex items-center justify-center text-brand-900">
            <ShieldCheck size={22} />
          </div>
          <div>
            <p className="text-white font-sora font-black tracking-tight leading-none">IWS Studio</p>
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/40 mt-1">
              Integrated Wellth Solutions
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={goToPublicSite}
          className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-white/60 hover:text-white transition-colors"
        >
          <ArrowLeft size={14} /> Back to website
        </button>
      </header>
      <div className="relative z-10 flex-1 flex items-center justify-center px-5 py-10">{content}</div>
    </div>
  );

  if (!authReady) {
    return shell(
      <div className="text-center text-white/60">
        <span className="inline-block w-8 h-8 rounded-full border-2 border-white/30 border-t-white animate-spin" />
        <p className="mt-4 text-[11px] font-black uppercase tracking-[0.3em]">Checking session…</p>
      </div>
    );
  }

  if (!user) {
    return shell(
      <div className="w-full max-w-md bg-white rounded-[2rem] shadow-2xl p-7 md:p-9 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-gold/20 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-brand-900">
            <Lock size={12} /> Admin access
          </div>
          <h1 className="text-3xl font-sora font-black tracking-tight text-brand-900">Content Studio</h1>
          <p className="text-sm text-brand-900/50 font-medium leading-relaxed">
            Sign in with an administrator account to manage the website's content, media and publishing.
          </p>
        </div>

        <form onSubmit={(event) => void handleEmailSignIn(event)} className="space-y-3.5">
          <div>
            <label htmlFor="admin-email" className="block text-[10px] font-black uppercase tracking-widest text-brand-900/60 mb-1.5">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@integratedwellth.co.za"
              className={INPUT_CLASS}
              disabled={busy !== null}
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="block text-[10px] font-black uppercase tracking-widest text-brand-900/60 mb-1.5">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              className={INPUT_CLASS}
              disabled={busy !== null}
            />
          </div>
          {formError && (
            <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-bold text-red-700" role="alert">
              {formError}
            </p>
          )}
          <AdminButton type="submit" variant="primary" className="w-full !py-3.5" busy={busy === 'email'} disabled={busy !== null}>
            Sign in
          </AdminButton>
        </form>

        <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-brand-900/30">
          <span className="h-px flex-1 bg-brand-900/10" /> or <span className="h-px flex-1 bg-brand-900/10" />
        </div>

        <div className="space-y-3">
          <AdminButton
            variant="secondary"
            className="w-full !py-3.5"
            onClick={() => void handleGoogleSignIn()}
            busy={busy === 'google'}
            disabled={busy !== null}
          >
            <Sparkles size={15} /> Continue with Google
          </AdminButton>
          <button
            type="button"
            onClick={enterDemoMode}
            className="w-full text-center text-[11px] font-black uppercase tracking-widest text-brand-900/45 hover:text-brand-900 transition-colors py-2"
          >
            Explore in local demo mode
          </button>
          <p className="text-[11px] leading-relaxed text-brand-900/40 font-medium text-center">
            Demo mode keeps all edits in this browser and never touches the live website.
          </p>
        </div>
      </div>
    );
  }

  if (checkingAdmin) {
    return shell(
      <div className="text-center text-white/70">
        <span className="inline-block w-8 h-8 rounded-full border-2 border-white/30 border-t-white animate-spin" />
        <p className="mt-4 text-[11px] font-black uppercase tracking-[0.3em]">Verifying admin access…</p>
      </div>
    );
  }

  if (!isAdmin) {
    return shell(
      <div className="w-full max-w-md bg-white rounded-[2rem] shadow-2xl p-7 md:p-9 space-y-5 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <AlertTriangle size={26} />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-sora font-black tracking-tight text-brand-900">Admin access required</h1>
          <p className="text-sm text-brand-900/55 font-medium leading-relaxed">
            {accessError || 'This account is not an administrator for the website studio.'}
          </p>
          <p className="text-xs text-brand-900/40 font-medium">Signed in as {user.email || user.uid}</p>
        </div>
        <div className="flex flex-col gap-2 pt-2">
          <AdminButton variant="secondary" className="w-full" onClick={() => void handleSignOut()}>
            <LogOut size={14} /> Sign in with another account
          </AdminButton>
          <button
            type="button"
            onClick={enterDemoMode}
            className="text-[11px] font-black uppercase tracking-widest text-brand-900/45 hover:text-brand-900 transition-colors py-2"
          >
            Explore in local demo mode
          </button>
        </div>
      </div>
    );
  }

  return (
    <AdminStudio
      api={api}
      userLabel={user.email || user.uid}
      isLocal={false}
      firebaseAvailable={firebaseAvailable}
      onSignOut={() => void handleSignOut()}
      onOpenSite={goToPublicSite}
    />
  );
};

export default AdminApp;

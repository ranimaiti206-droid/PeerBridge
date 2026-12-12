import { initializeApp } from 'firebase/app';
import {
  browserPopupRedirectResolver,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// Mandatory: pass firestoreDatabaseId explicitly for named Enterprise Firestore database
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface AuthErrorDetail {
  code: string;
  message: string;
  canTryRedirect: boolean;
  inIframe: boolean;
}

export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function formatFirebaseAuthError(error: unknown): AuthErrorDetail {
  const inIframe = isRunningInIframe();
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error);

  switch (code) {
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: inIframe
          ? 'The Google Sign-In popup closed before finishing (embedded previews or strict browsers often close cross-origin popups). Retry the popup, use Redirect Sign-In, or open PeerBridge in a new browser tab.'
          : 'Google Sign-In was cancelled because the popup window closed before completing authentication. Please try again or use Redirect Sign-In.',
        canTryRedirect: true,
        inIframe,
      };
    case 'auth/popup-blocked':
      return {
        code,
        message:
          'Your browser blocked the Google Sign-In popup window. Allow popups for this site or continue using Redirect Sign-In.',
        canTryRedirect: true,
        inIframe,
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message:
          'A previous sign-in popup was still active and got cancelled. Please click Continue with Google once and wait for the popup to load.',
        canTryRedirect: true,
        inIframe,
      };
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return {
        code,
        message: `Domain "${host}" is not in Firebase Authentication authorized domains. Add it in Firebase Console → Authentication → Settings → Authorized domains.`,
        canTryRedirect: false,
        inIframe,
      };
    }
    case 'auth/operation-not-allowed':
      return {
        code,
        message:
          'Google Sign-In is not enabled in Firebase Authentication for this project.',
        canTryRedirect: false,
        inIframe,
      };
    case 'auth/operation-not-supported-in-this-environment':
      return {
        code,
        message:
          'Popup authentication is restricted in this browser environment. Try Redirect Sign-In or open PeerBridge in a standalone browser tab.',
        canTryRedirect: true,
        inIframe,
      };
    case 'auth/network-request-failed':
      return {
        code,
        message:
          'Network error while contacting Google Sign-In. Check your internet connection and try again.',
        canTryRedirect: false,
        inIframe,
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message:
          'An account already exists with this email using a different sign-in provider.',
        canTryRedirect: false,
        inIframe,
      };
    case 'auth/user-disabled':
      return {
        code,
        message: 'This Google account has been disabled in Firebase Authentication.',
        canTryRedirect: false,
        inIframe,
      };
    default:
      return {
        code: code || 'auth/unknown',
        message: rawMessage || 'Unable to complete Google Sign-In. Please try again.',
        canTryRedirect: true,
        inIframe,
      };
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

let popupInFlight: Promise<User | null> | null = null;

export async function signInWithGooglePopup(): Promise<User | null> {
  if (popupInFlight) {
    return popupInFlight;
  }

  popupInFlight = (async () => {
    try {
      const credential = await signInWithPopup(
        auth,
        googleProvider,
        browserPopupRedirectResolver
      );
      return credential.user;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code || '')
          : '';

      // Automatic redirect fallback when popup is blocked in a top-level browser tab
      if (
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment') &&
        !isRunningInIframe()
      ) {
        await signInWithRedirect(auth, googleProvider, browserPopupRedirectResolver);
        return null;
      }

      throw error;
    } finally {
      popupInFlight = null;
    }
  })();

  return popupInFlight;
}

export async function signInWithGoogleRedirectFallback(): Promise<void> {
  await signInWithRedirect(auth, googleProvider, browserPopupRedirectResolver);
}

export async function resolveGoogleRedirectResult(): Promise<User | null> {
  const result = await getRedirectResult(auth, browserPopupRedirectResolver);
  return result?.user ?? null;
}

export async function signOutFirebaseSession(): Promise<void> {
  await signOut(auth);
}

export { firebaseConfig };

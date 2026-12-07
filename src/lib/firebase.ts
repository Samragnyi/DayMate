import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { deleteToken, getMessaging, getToken, isSupported, onMessage, type MessagePayload } from 'firebase/messaging';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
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

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on nonexistent test doc still proves Firestore connectivity
    return true;
  }
}

export interface PushRegistrationResult {
  status: 'registered' | 'permission_denied' | 'missing_vapid' | 'unsupported' | 'error';
  tokenId?: string;
  message?: string;
}

const TOKEN_DOC_STORAGE_KEY = 'daymate_push_token_doc_id';

function buildFcmSwUrl(): string {
  const params = new URLSearchParams({
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    storageBucket: firebaseConfig.storageBucket,
    messagingSenderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId,
  });
  return `/firebase-messaging-sw.js?${params.toString()}`;
}

export function hasVapidKeyConfigured(): boolean {
  return Boolean((import.meta.env.VITE_FIREBASE_VAPID_KEY || '').trim());
}

export async function registerPushNotifications(userId: string): Promise<PushRegistrationResult> {
  try {
    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
      return { status: 'unsupported', message: 'Browser notifications are not supported on this device.' };
    }

    const permission =
      Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    if (permission !== 'granted') {
      return { status: 'permission_denied', message: 'Notification permission was not granted.' };
    }

    const vapidKey = (import.meta.env.VITE_FIREBASE_VAPID_KEY || '').trim();
    if (!vapidKey) {
      return {
        status: 'missing_vapid',
        message: 'Local browser alerts enabled. Set VITE_FIREBASE_VAPID_KEY to enable background FCM push delivery.',
      };
    }

    const supported = await isSupported();
    if (!supported) {
      return { status: 'unsupported', message: 'FCM background messaging is not supported in this browser.' };
    }

    const swRegistration = await navigator.serviceWorker.register(buildFcmSwUrl(), {
      scope: '/firebase-cloud-messaging-push-scope',
    });

    const messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: swRegistration,
    });

    if (!token) {
      return { status: 'error', message: 'Could not obtain a push registration token.' };
    }

    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    const tokenId = `web_${btoa(token).replace(/[^a-zA-Z0-9]/g, '').slice(0, 32)}`;
    const tokenRef = doc(db, 'users', userId, 'push_tokens', tokenId);

    const storedId = localStorage.getItem(TOKEN_DOC_STORAGE_KEY);
    if (storedId === tokenId) {
      await updateDoc(tokenRef, {
        token: token.slice(0, 512),
        platform: isStandalone ? 'pwa' : 'web',
        userAgent: navigator.userAgent.slice(0, 200),
        enabled: true,
        updatedAt: serverTimestamp(),
      }).catch(async () => {
        await setDoc(tokenRef, {
          ownerId: userId,
          token: token.slice(0, 512),
          platform: isStandalone ? 'pwa' : 'web',
          userAgent: navigator.userAgent.slice(0, 200),
          enabled: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    } else {
      await setDoc(tokenRef, {
        ownerId: userId,
        token: token.slice(0, 512),
        platform: isStandalone ? 'pwa' : 'web',
        userAgent: navigator.userAgent.slice(0, 200),
        enabled: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    localStorage.setItem(TOKEN_DOC_STORAGE_KEY, tokenId);
    return { status: 'registered', tokenId };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Unable to register background push notifications.',
    };
  }
}

export async function unregisterPushNotifications(userId: string): Promise<void> {
  try {
    const tokenId = localStorage.getItem(TOKEN_DOC_STORAGE_KEY);
    if (tokenId) {
      await deleteDoc(doc(db, 'users', userId, 'push_tokens', tokenId)).catch(() => undefined);
      localStorage.removeItem(TOKEN_DOC_STORAGE_KEY);
    }
    const supported = await isSupported().catch(() => false);
    if (supported) {
      const messaging = getMessaging(app);
      await deleteToken(messaging).catch(() => undefined);
    }
  } catch {
    // Non-blocking cleanup
  }
}

export async function listenForegroundPush(
  handler: (payload: MessagePayload) => void
): Promise<() => void> {
  try {
    const supported = await isSupported();
    if (!supported || !hasVapidKeyConfigured()) return () => undefined;
    const messaging = getMessaging(app);
    return onMessage(messaging, handler);
  } catch {
    return () => undefined;
  }
}

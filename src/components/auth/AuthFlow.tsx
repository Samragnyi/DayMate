import React, { useEffect, useState } from 'react';
import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar as CalendarIcon,
  Camera,
  Check,
  Compass,
  Droplets,
  Eye,
  EyeOff,
  Flower2,
  Footprints,
  Heart,
  Home,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User as UserIcon,
  Wind,
} from 'lucide-react';
import { auth, googleProvider } from '../../lib/firebase';
import { isValidEmail, validatePassword } from '../../lib/validation';
import { ROUTINE_TEMPLATES } from '../../lib/templates';
import { formatTime12 } from '../../lib/utils';
import { useDayMate } from '../../context/DayMateContext';
import { DayMateLogo } from '../DayMateLogo';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { PWAInstallButton } from '../PWAInstallButton';
import { BloomingFlowerProgress } from '../stationery/BloomingFlowerProgress';
import {
  BunnyCloudPedestal,
  DreamyCloudMoon,
  DreamyHeroBackdrop,
  PastelButterfly,
  PressedLavenderSprig,
  SatinBow,
  SparkleCluster,
  StickyNote,
  WashiTape,
} from '../stationery/StationeryDecor';
import { Button, Card, CircularProgress, Input } from '../ui/Primitives';

type AuthScreen = 'welcome' | 'login' | 'signup' | 'forgot' | 'reset';

type PeekSide = 'top' | 'right' | 'bottom' | 'left';
const PEEK_SIDES: PeekSide[] = ['top', 'right', 'bottom', 'left'];

/**
 * Single edge-anchored transform frame per card border:
 * origin sits right ON the edge with local -Y pointing OUTWARD from the card.
 */
const PEEK_SIDE_ANCHOR: Record<PeekSide, { className: string; rotation: number }> = {
  top: { className: 'top-0 right-[92px] sm:right-[112px]', rotation: 0 },
  right: { className: 'right-0 top-[44%]', rotation: 90 },
  bottom: { className: 'bottom-0 left-[92px] sm:left-[112px]', rotation: 180 },
  left: { className: 'left-0 top-[44%]', rotation: -90 },
};

/**
 * Animated bunny hiding behind all four sides of the auth card.
 * Reuses the aligned 702x991 sprite torso + synced SVG blinking eyes and smile.
 */
const PeekingLoginBunny: React.FC<{ side: PeekSide }> = ({ side }) => {
  const { className, rotation } = PEEK_SIDE_ANCHOR[side];
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={side}
        exit={{ transition: { duration: 0.36 } }}
        className={`pointer-events-none select-none absolute ${className} z-0 w-0 h-0`}
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <motion.div
          role="img"
          aria-label="Pastel white bunny peeking shyly around every side of the login card while blinking and smiling"
          initial={{ y: 120, rotate: 0 }}
          animate={{
            y: [120, 0, 0, 12, 0],
            rotate: [0, -2.5, 2.5, -3, 0],
          }}
          exit={{
            y: 120,
            rotate: 0,
            transition: { duration: 0.36, ease: 'easeIn' },
          }}
          transition={{
            duration: 2.6,
            times: [0, 0.18, 0.56, 0.78, 1],
            ease: 'easeInOut',
          }}
          className="relative -top-[96px] sm:-top-[108px] -ml-[72px] sm:-ml-[80px] aspect-[702/991] w-36 sm:w-40 origin-bottom drop-shadow-[0_10px_22px_rgba(139,116,235,0.24)]"
        >
          {/* Torso / head / ears / hair clip / rosy cheeks */}
          <img
            src="/src/assets/images/bunny_body_torso.png"
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="relative z-10 w-full h-full object-contain"
          />

          {/* Aligned animated SVG eyes & smile */}
          <svg
            viewBox="0 0 702 991"
            fill="none"
            aria-hidden="true"
            className="absolute inset-0 z-20 w-full h-full"
          >
            <defs>
              <clipPath id="bunny-peek-open-smile-clip">
                <path d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z" />
              </clipPath>
            </defs>

            {/* Left eye */}
            <g transform="translate(241 377.5) rotate(6.96)">
              <motion.g
                animate={{
                  scaleY: [1, 1, 0.08, 0.08, 1, 1, 0.08, 0.08, 1],
                  opacity: [1, 1, 0, 0, 1, 1, 0, 0, 1],
                }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.28, 0.32, 0.41, 0.45, 0.68, 0.72, 0.77, 0.81],
                  ease: 'easeInOut',
                }}
              >
                <ellipse cx="0" cy="0" rx="17" ry="17.5" fill="#805347" />
                <ellipse cx="-5" cy="-6" rx="4.5" ry="4" fill="#fff6f0" opacity="0.65" />
              </motion.g>
              <motion.path
                d="M -18 5 Q 0 -14 18 5"
                stroke="#795144"
                strokeWidth="7.5"
                strokeLinecap="round"
                fill="none"
                animate={{
                  opacity: [0, 0, 1, 1, 0, 0, 1, 1, 0],
                  scaleY: [0.6, 0.6, 1, 1, 0.6, 0.6, 1, 1, 0.6],
                }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.28, 0.32, 0.41, 0.45, 0.68, 0.72, 0.77, 0.81],
                  ease: 'easeInOut',
                }}
              />
            </g>

            {/* Right eye */}
            <g transform="translate(413 398.5) rotate(6.96)">
              <motion.g
                animate={{
                  scaleY: [1, 1, 0.08, 0.08, 1, 1, 0.08, 0.08, 1],
                  opacity: [1, 1, 0, 0, 1, 1, 0, 0, 1],
                }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.28, 0.32, 0.41, 0.45, 0.68, 0.72, 0.77, 0.81],
                  ease: 'easeInOut',
                }}
              >
                <ellipse cx="0" cy="0" rx="17" ry="17.5" fill="#805347" />
                <ellipse cx="-5" cy="-6" rx="4.5" ry="4" fill="#fff6f0" opacity="0.65" />
              </motion.g>
              <motion.path
                d="M -18 5 Q 0 -14 18 5"
                stroke="#795144"
                strokeWidth="7.5"
                strokeLinecap="round"
                fill="none"
                animate={{
                  opacity: [0, 0, 1, 1, 0, 0, 1, 1, 0],
                  scaleY: [0.6, 0.6, 1, 1, 0.6, 0.6, 1, 1, 0.6],
                }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.28, 0.32, 0.41, 0.45, 0.68, 0.72, 0.77, 0.81],
                  ease: 'easeInOut',
                }}
              />
            </g>

            {/* Nose & shy-to-happy smile */}
            <g transform="translate(318 408) rotate(6.96)">
              <path
                d="M -10 -12 Q 0 -15 10 -12 Q 11 -6 0 -2 Q -11 -6 -10 -12 Z"
                fill="#7b5147"
              />
              <line x1="0" y1="-4" x2="0" y2="3" stroke="#795144" strokeWidth="5.5" strokeLinecap="round" />

              {/* Sweet :3 smile */}
              <motion.path
                d="M -30 4 Q -15 21 0 3 Q 15 21 30 4"
                stroke="#795144"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                animate={{ opacity: [1, 1, 0, 0, 1, 1] }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.24, 0.32, 0.66, 0.74, 1],
                  ease: 'easeInOut',
                }}
              />

              {/* Cheerful open smile while peeking happily */}
              <motion.g
                animate={{
                  opacity: [0, 0, 1, 1, 0, 0],
                  scaleY: [0.2, 0.2, 1.02, 1.02, 0.2, 0.2],
                  scaleX: [0.85, 0.85, 1.02, 1.02, 0.85, 0.85],
                }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.24, 0.32, 0.66, 0.74, 1],
                  ease: 'easeInOut',
                }}
              >
                <path
                  d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z"
                  fill="#c96f80"
                />
                <g clipPath="url(#bunny-peek-open-smile-clip)">
                  <ellipse cx="0" cy="23" rx="15" ry="9" fill="#f7b2c1" />
                </g>
                <path
                  d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z"
                  stroke="#795144"
                  strokeWidth="5.5"
                  strokeLinejoin="round"
                  fill="none"
                />
              </motion.g>
            </g>
          </svg>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

/**
 * Little curled bunny paws gripping whichever border of the login card she is peeking over.
 */
const PeekingBunnyPaws: React.FC<{ side: PeekSide }> = ({ side }) => {
  const { className, rotation } = PEEK_SIDE_ANCHOR[side];
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={side}
        aria-hidden="true"
        exit={{ transition: { duration: 0.25 } }}
        className={`pointer-events-none select-none absolute ${className} z-20 w-0 h-0`}
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <motion.div
          initial={{ opacity: 0, scaleY: 0.4, y: 6 }}
          animate={{
            opacity: [0, 1, 1, 1, 1],
            scaleY: [0.4, 1, 1, 1, 1],
            y: [6, 0, 0, 1.5, 0],
          }}
          exit={{
            opacity: 0,
            scaleY: 0.4,
            y: 6,
            transition: { duration: 0.25, ease: 'easeIn' },
          }}
          transition={{
            duration: 2.6,
            times: [0, 0.18, 0.56, 0.78, 1],
            ease: 'easeInOut',
          }}
          className="relative -top-[10px] -ml-[42px] sm:-ml-[48px] w-[84px] sm:w-[96px] flex items-end justify-between"
        >
          {[0, 1].map((idx) => (
            <svg
              key={idx}
              viewBox="0 0 38 24"
              fill="none"
              className="w-7 sm:w-8 h-auto drop-shadow-[0_3px_4px_rgba(44,34,66,0.22)]"
            >
              <path
                d="M 4 14 C 4 6, 11 2.5, 19 2.5 C 27 2.5, 34 6, 34 14 C 34 19, 29.5 21.5, 19 21.5 C 8.5 21.5, 4 19, 4 14 Z"
                fill="#fbeae2"
                stroke="#795144"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path d="M 14 14.5 C 14 16.5, 14 18.5, 14.5 20" stroke="#795144" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
              <path d="M 24 14.5 C 24 16.5, 24 18.5, 23.5 20" stroke="#795144" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            </svg>
          ))}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export const AuthFlow: React.FC = () => {
  const { user, theme, setTheme, logout, enterDemoMode } = useDayMate();

  const [screen, setScreen] = useState<AuthScreen>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'resetPassword' && params.get('oobCode')) {
      return 'reset';
    }
    return 'welcome';
  });
  const [peekSide, setPeekSide] = useState<PeekSide>('top');

  useEffect(() => {
    if (screen === 'welcome') return;
    const timer = window.setInterval(() => {
      setPeekSide((prev) => PEEK_SIDES[(PEEK_SIDES.indexOf(prev) + 1) % PEEK_SIDES.length]);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [screen]);

  const [selectedTemplateId, setSelectedTemplateId] = useState(ROUTINE_TEMPLATES[0].id);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetCode, setResetCode] = useState(() => new URLSearchParams(window.location.search).get('oobCode') || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [providerHelp, setProviderHelp] = useState(false);

  const [previewHabits, setPreviewHabits] = useState([
    { id: 'h1', title: 'Morning botanical walk', subtitle: '25 active minutes', done: true, kind: 'move' as const },
    { id: 'h2', title: 'Herbal tea & water carafe', subtitle: '8 glasses today', done: true, kind: 'water' as const },
    { id: 'h3', title: 'Evening lavender wind-down', subtitle: '5 calm minutes', done: false, kind: 'mindful' as const },
  ]);
  const [previewBreathing, setPreviewBreathing] = useState(false);

  useEffect(() => {
    setError(null);
    setNotice(null);
    setProviderHelp(false);
  }, [screen]);

  const mapFirebaseAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/email-already-in-use') return 'An account already exists with this email. Try logging in instead.';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Incorrect email or password. Please check your credentials or reset your password.';
    }
    if (code === 'auth/too-many-requests') return 'Too many attempts. Please wait a moment and try again.';
    if (code === 'auth/popup-closed-by-user') return 'Google sign-in popup was closed before finishing.';
    if (code === 'auth/popup-blocked') {
      return 'Browser blocked the Google sign-in popup. Please allow popups for this site or sign in with email.';
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Sign-in is not yet authorized for "${host}". Add "${host}" under Firebase Console -> Authentication -> Settings -> Authorized domains, or explore the Live Demo.`;
    }
    if (code === 'auth/operation-not-allowed') {
      setProviderHelp(true);
      return 'Email/Password sign-in is not yet enabled in Firebase Console. You can sign in instantly with Google below, or explore the interactive demo.';
    }
    return err instanceof Error ? err.message : 'Authentication could not be completed.';
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError('Please enter your name.');
    if (!isValidEmail(email)) return setError('Please enter a valid email address.');
    const pwErr = validatePassword(password);
    if (pwErr) return setError(pwErr);
    if (password !== confirmPassword) return setError('Passwords do not match.');

    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await sendEmailVerification(cred.user);
      setNotice('Account created! Please check your inbox for the verification link.');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(email)) return setError('Please enter a valid email address.');
    if (!password) return setError('Please enter your password.');

    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(email)) return setError('Please enter the email address associated with your account.');
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setNotice('Password reset instructions have been sent to your email address.');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!resetCode.trim()) return setError('Reset code is missing or expired.');
    const pwErr = validatePassword(password);
    if (pwErr) return setError(pwErr);
    if (password !== confirmPassword) return setError('Passwords do not match.');

    setBusy(true);
    try {
      await confirmPasswordReset(auth, resetCode.trim(), password);
      setNotice('Your password has been updated. You can now log in.');
      setScreen('login');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  // Email verification gate
  if (user && !user.emailVerified) {
    return (
      <div className="min-h-screen bg-[var(--dm-bg)] dm-paper-grid dm-ambient-light dark:dm-ambient-dark flex flex-col">
        <header className="flex items-center justify-between gap-6 px-6 py-4 max-w-6xl w-full mx-auto">
          <DayMateLogo />
          <div className="flex items-center gap-3">
            <ThemeSwitcher theme={theme} onChange={setTheme} compact />
            <Button variant="ghost" size="sm" onClick={logout}>Sign Out</Button>
          </div>
        </header>
        <main className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="max-w-md w-full space-y-3">
            <div className="flex justify-start">
              <Button variant="outline" size="sm" onClick={logout}>
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            </div>
            <Card className="w-full space-y-5 text-center relative">
              <WashiTape tone="blush" className="absolute -top-2 left-1/2 -translate-x-1/2" />
              <div className="w-12 h-12 rounded-2xl bg-[var(--dm-accent-soft)] text-[var(--dm-accent)] flex items-center justify-center mx-auto">
                <Mail className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-bold">Verify your email to continue</h1>
                <p className="text-sm text-[var(--dm-text-muted)]">
                  We sent a verification link to <strong className="text-[var(--dm-text)]">{user.email}</strong>.
                  Confirming your email keeps your routines, photos, and private wellness logs protected.
                </p>
              </div>
              {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400">{notice}</p>}
              {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
              <div className="space-y-2.5 pt-1">
                <Button
                  className="w-full"
                  onClick={async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      await auth.currentUser?.reload();
                      if (auth.currentUser?.emailVerified) {
                        window.location.reload();
                      } else {
                        setNotice('Not verified yet—please click the link in your email and try again.');
                      }
                    } catch (err) {
                      setError(mapFirebaseAuthError(err));
                    } finally {
                      setBusy(false);
                    }
                  }}
                  disabled={busy}
                >
                  <RefreshCw className="w-4 h-4" />
                  I&apos;ve Verified — Continue
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      if (auth.currentUser) {
                        await sendEmailVerification(auth.currentUser);
                        setNotice('Verification link resent. Check your inbox and spam folder.');
                      }
                    } catch (err) {
                      setError(mapFirebaseAuthError(err));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Resend Verification Email
                </Button>
                <Button variant="ghost" className="w-full" onClick={handleGoogleSignIn} disabled={busy}>
                  Continue with Google instead
                </Button>
              </div>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  const activeTemplate = ROUTINE_TEMPLATES.find((t) => t.id === selectedTemplateId) || ROUTINE_TEMPLATES[0];
  const doneCount = previewHabits.filter((h) => h.done).length;
  const bloomPercent = Math.round((doneCount / previewHabits.length) * 100);
  const liveScore = 58 + Math.round((doneCount / previewHabits.length) * 42);

  return (
    <div className="min-h-screen bg-[var(--dm-bg)] dm-paper-grid dm-ambient-light dark:dm-ambient-dark flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--dm-border)] bg-[var(--dm-bg)]/88 backdrop-blur-md">
        <div className="flex items-center justify-between gap-8 px-4 sm:px-6 py-3.5 max-w-7xl w-full mx-auto">
          <a
            href="#welcome"
            onClick={(e) => {
              e.preventDefault();
              setScreen('welcome');
            }}
            className="whitespace-nowrap shrink-0"
          >
            <DayMateLogo />
          </a>

          <nav
            className="hidden md:flex items-center gap-7 lg:gap-9 px-7 h-11 rounded-full bg-white/95 dark:bg-[#19122e]/90 border border-[var(--dm-border)] shadow-[0_8px_28px_-6px_rgba(139,116,235,0.2)]"
            aria-label="Landing navigation"
          >
            <a
              href="#welcome"
              title="Home"
              aria-label="Home"
              onClick={(e) => {
                e.preventDefault();
                setScreen('welcome');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="p-1.5 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
            >
              <Home className="w-[18px] h-[18px] stroke-[1.8]" />
            </a>
            <a
              href="#templates"
              title="Routines & Planner"
              aria-label="Routines & Planner"
              onClick={() => setScreen('welcome')}
              className="p-1.5 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
            >
              <CalendarIcon className="w-[18px] h-[18px] stroke-[1.8]" />
            </a>
            <button
              type="button"
              title="Log In"
              aria-label="Log In"
              onClick={() => setScreen('login')}
              className="p-1.5 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors cursor-pointer"
            >
              <UserIcon className="w-[18px] h-[18px] stroke-[1.8]" />
            </button>
            <a
              href="#themes"
              title="Themes"
              aria-label="Themes"
              onClick={() => setScreen('welcome')}
              className="p-1.5 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
            >
              <Settings className="w-[18px] h-[18px] stroke-[1.8]" />
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeSwitcher theme={theme} onChange={setTheme} compact />
            <Button
              size="sm"
              className="rounded-full px-5"
              onClick={() => (screen === 'login' ? setScreen('signup') : setScreen('login'))}
            >
              {screen === 'login' ? 'Create Account' : 'Log In'}
            </Button>
          </div>
        </div>
      </header>

      {screen === 'welcome' ? (
        <main className="flex-1">
          {/* Dreamy Lavender Hero Section */}
          <section
            id="welcome"
            className="relative overflow-hidden border-b border-[var(--dm-border)]"
          >
            <DreamyHeroBackdrop />

            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-10 lg:pt-12 lg:pb-12">
              {/* Top 2-Column Hero Split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
                {/* Left Copy & Actions */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-6 flex flex-col justify-center gap-5"
                >
                  <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--dm-accent)]">
                    <Sparkles className="w-4 h-4 dm-twinkle" />
                    <span>DayMate · Digital Lavender Diary &amp; Self-Care</span>
                  </div>

                  <h1
                    className="font-display font-bold tracking-tight text-[var(--dm-text)] leading-[1.08]"
                    style={{ fontSize: 'clamp(2.35rem, 4.1vw, 3.65rem)', textWrap: 'balance' }}
                  >
                    A gentle lavender journal for your{' '}
                    <span className="relative inline-block font-hand text-[var(--dm-accent)] font-bold text-[1.18em] leading-none pr-1">
                      calmest
                      <svg
                        viewBox="0 0 180 18"
                        fill="none"
                        aria-hidden="true"
                        className="absolute -bottom-1.5 left-0 w-full h-3 pointer-events-none"
                      >
                        <path
                          d="M4 11C48 4 128 3 172 9"
                          stroke="currentColor"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                          opacity="0.78"
                        />
                        <path
                          d="M174 3L175.5 6.5L179 8L175.5 9.5L174 13L172.5 9.5L169 8L172.5 6.5Z"
                          fill="currentColor"
                          opacity="0.85"
                        />
                      </svg>
                    </span>{' '}
                    daily rhythm.
                  </h1>

                  <p className="text-base text-[var(--dm-text-muted)] leading-relaxed max-w-xl">
                    Plan soothing routines, watch habit flowers bloom, track hydration &amp; moonlit sleep, and collect cozy photo memories inside one pastel self-care diary.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Button size="lg" onClick={() => enterDemoMode(false)} className="rounded-full px-6 shadow-md">
                      <Compass className="w-4 h-4" />
                      Explore Live Workspace
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={handleGoogleSignIn}
                      disabled={busy}
                      className="rounded-full px-6 bg-[var(--dm-surface)]/80 dark:bg-[#19122e]/75 backdrop-blur-sm"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Continue with Google
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--dm-text-muted)]">
                    <button
                      type="button"
                      onClick={() => setScreen('signup')}
                      className="text-[var(--dm-accent)] font-medium hover:underline cursor-pointer"
                    >
                      Sign up with email
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setScreen('login')}
                      className="hover:text-[var(--dm-text)] hover:underline cursor-pointer"
                    >
                      Already have an account? Log in
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => enterDemoMode(true)}
                      className="hover:text-[var(--dm-text)] hover:underline cursor-pointer"
                    >
                      Preview Onboarding
                    </button>
                  </div>

                  {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                </motion.div>

                {/* Right Column: Dreamy Cloud Stage + Flowers + Sparkles + Butterflies + Jumping Bunny */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-6 relative min-h-[340px] sm:min-h-[395px] flex flex-col items-center justify-end pt-6 pb-2 select-none"
                >
                  {/* Delicate glowing ribbon trails around the bunny */}
                  <svg
                    viewBox="0 0 460 360"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full opacity-85"
                  >
                    <defs>
                      <linearGradient id="dmBunnyRibbon" x1="150" y1="68" x2="40" y2="310" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#F5D0FE" stopOpacity="0.95" />
                        <stop offset="48%" stopColor="#C4B5FD" stopOpacity="0.6" />
                        <stop offset="100%" stopColor="#E9D5FF" stopOpacity="0.1" />
                      </linearGradient>
                      <linearGradient id="dmBunnyRibbonRight" x1="330" y1="220" x2="395" y2="278" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#F5D0FE" stopOpacity="0.7" />
                        <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M168 72C94 96 86 154 176 172C280 194 140 242 28 312"
                      stroke="url(#dmBunnyRibbon)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M326 226C364 234 388 254 374 274"
                      stroke="url(#dmBunnyRibbonRight)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    {/* Diamond sparkle at the upper swoosh tip */}
                    <path d="M170 64L172 70L178 72L172 74L170 80L168 74L162 72L168 70Z" fill="#F5D0FE" />
                  </svg>

                  {/* Paired fluttering pastel butterflies */}
                  <PastelButterfly className="absolute left-[14%] sm:left-[18%] top-2 w-11 h-10 opacity-95 pointer-events-none" />
                  <PastelButterfly className="hidden sm:block absolute right-[10%] top-8 w-8 h-7 opacity-85 rotate-12 pointer-events-none" />

                  {/* Plump golden 4-point star + sparkle cluster on left */}
                  <svg
                    viewBox="0 0 36 36"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[10%] sm:left-[13%] top-[24%] w-7 h-7 dm-twinkle"
                  >
                    <path
                      d="M18 3C20.2 12 24 15.8 33 18C24 20.2 20.2 24 18 33C15.8 24 12 20.2 3 18C12 15.8 15.8 12 18 3Z"
                      fill="#FDE68A"
                    />
                  </svg>
                  <SparkleCluster className="absolute left-[8%] sm:left-[11%] bottom-[32%] w-10 h-10 opacity-85 pointer-events-none" />

                  {/* Floating pastel 5-petal flowers beside the bunny's left side */}
                  <svg
                    viewBox="0 0 40 40"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[16%] sm:left-[21%] top-[38%] w-7 h-7 dm-float"
                  >
                    {[0, 72, 144, 216, 288].map((deg) => (
                      <ellipse
                        key={deg}
                        cx="20"
                        cy="10"
                        rx="5.2"
                        ry="7.4"
                        fill="#EAB8F5"
                        stroke="#7A5DA8"
                        strokeOpacity="0.38"
                        strokeWidth="1"
                        transform={`rotate(${deg} 20 20)`}
                      />
                    ))}
                    <circle cx="20" cy="20" r="4.2" fill="#FEF08A" />
                  </svg>
                  <svg
                    viewBox="0 0 40 40"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[14%] sm:left-[18%] bottom-[26%] w-8 h-8 dm-float-slow"
                  >
                    {[0, 72, 144, 216, 288].map((deg) => (
                      <ellipse
                        key={deg}
                        cx="20"
                        cy="10"
                        rx="5.4"
                        ry="7.6"
                        fill="#F8D2EC"
                        stroke="#7B5E7B"
                        strokeOpacity="0.4"
                        strokeWidth="1"
                        transform={`rotate(${deg} 20 20)`}
                      />
                    ))}
                    <circle cx="20" cy="20" r="4.4" fill="#FDE68A" />
                  </svg>

                  {/* Top-right golden star & hand-drawn pastel heart */}
                  <svg
                    viewBox="0 0 28 28"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute right-[16%] sm:right-[20%] top-[10%] w-5 h-5 dm-twinkle"
                  >
                    <path d="M14 2L16.5 11.5L26 14L16.5 16.5L14 26L11.5 16.5L2 14L11.5 11.5Z" fill="#FDE68A" />
                  </svg>
                  <svg
                    viewBox="0 0 36 32"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute right-[12%] sm:right-[15%] top-[40%] w-7 h-7 opacity-85 dm-float"
                  >
                    <path
                      d="M18 28C18 28 5 19.5 5 11.2C5 7.4 8 4.5 11.6 4.5C14.1 4.5 16.4 6 18 8.2C19.6 6 21.9 4.5 24.4 4.5C28 4.5 31 7.4 31 11.2C31 19.5 18 28 18 28Z"
                      className="stroke-[#8b74eb]/80 dark:stroke-[#f5e8ff]/90"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <SparkleCluster className="absolute right-[6%] sm:right-[9%] top-[48%] w-10 h-10 opacity-85 pointer-events-none" />

                  <motion.div
                    animate={{
                      y: [0, -26, 0, -26, 0],
                      x: [-5, 0, 5, 0, -5],
                      rotate: [-3.5, 0, 3.5, 0, -3.5],
                      scaleY: [0.95, 1.05, 0.95, 1.05, 0.95],
                      scaleX: [1.03, 0.97, 1.03, 0.97, 1.03],
                    }}
                    transition={{
                      duration: 1.6,
                      times: [0, 0.25, 0.5, 0.75, 1],
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="relative z-10 origin-bottom"
                  >
                    <div
                      role="img"
                      aria-label="Pastel white bunny hopping alternately from one leg to the other while waving the opposite paw, blinking her eyes, and smiling happily"
                      className="relative aspect-[702/991] w-48 sm:w-56 md:w-60 drop-shadow-[0_14px_26px_rgba(139,116,235,0.28)]"
                    >
                      {/* Left leg (viewer's left): planted at t=0, tucked up playfully at t=0.5 */}
                      <motion.img
                        src="/src/assets/images/bunny_leg_left.png"
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        animate={{
                          y: [0, -8, -19, -5, 0],
                          rotate: [0, 8, 16, 4, 0],
                        }}
                        transition={{
                          duration: 1.6,
                          times: [0, 0.25, 0.5, 0.75, 1],
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        style={{ transformOrigin: '40.81% 84.76%' }}
                        className="absolute inset-0 z-0 w-full h-full object-contain pointer-events-none"
                      />
                      {/* Right leg (viewer's right): tucked up playfully at t=0, planted at t=0.5 */}
                      <motion.img
                        src="/src/assets/images/bunny_leg_right.png"
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        animate={{
                          y: [-19, -5, 0, -8, -19],
                          rotate: [-16, -4, 0, -8, -16],
                        }}
                        transition={{
                          duration: 1.6,
                          times: [0, 0.25, 0.5, 0.75, 1],
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        style={{ transformOrigin: '60.54% 84.36%' }}
                        className="absolute inset-0 z-0 w-full h-full object-contain pointer-events-none"
                      />
                      {/* Left arm (viewer's left): relaxed at t=0 (left leg planted), waves wide UP at t=0.5 (right leg planted) */}
                      <motion.img
                        src="/src/assets/images/bunny_arm_left.png"
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        animate={{
                          rotate: [-14, 4, 22, -6, -14],
                        }}
                        transition={{
                          duration: 1.6,
                          times: [0, 0.25, 0.5, 0.75, 1],
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        style={{ transformOrigin: '20.94% 52.47%' }}
                        className="absolute inset-0 z-0 w-full h-full object-contain pointer-events-none"
                      />
                      {/* Right arm (viewer's right): waves wide UP at t=0 (left leg planted), relaxed at t=0.5 (right leg planted) */}
                      <motion.img
                        src="/src/assets/images/bunny_arm_right.png"
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        animate={{
                          rotate: [-22, 6, 14, -4, -22],
                        }}
                        transition={{
                          duration: 1.6,
                          times: [0, 0.25, 0.5, 0.75, 1],
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        style={{ transformOrigin: '78.21% 52.47%' }}
                        className="absolute inset-0 z-0 w-full h-full object-contain pointer-events-none"
                      />
                      {/* Bunny torso / head / belly curve sitting cleanly in front of all limbs */}
                      <img
                        src="/src/assets/images/bunny_body_torso.png"
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="relative z-10 w-full h-full object-contain pointer-events-none"
                      />
                      {/* Animated SVG face overlay locked to exact 702x991 sprite coordinates */}
                      <svg
                        viewBox="0 0 702 991"
                        fill="none"
                        aria-hidden="true"
                        className="absolute inset-0 z-20 w-full h-full pointer-events-none"
                      >
                        <defs>
                          <clipPath id="bunny-open-smile-clip">
                            <path d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z" />
                          </clipPath>
                        </defs>

                        {/* Left eye (center 241, 377.5) */}
                        <g transform="translate(241 377.5) rotate(6.96)">
                          <motion.g
                            animate={{
                              scaleY: [1, 1, 0.08, 0.08, 1, 1, 0.08, 0.08, 1, 1],
                              opacity: [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
                            }}
                            transition={{
                              duration: 3.2,
                              times: [0, 0.17, 0.21, 0.34, 0.38, 0.65, 0.69, 0.75, 0.79, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          >
                            <ellipse cx="0" cy="0" rx="17" ry="17.5" fill="#805347" />
                            <ellipse cx="-5" cy="-6" rx="4.5" ry="4" fill="#fff6f0" opacity="0.6" />
                          </motion.g>
                          <motion.path
                            d="M -18 5 Q 0 -14 18 5"
                            stroke="#795144"
                            strokeWidth="7.5"
                            strokeLinecap="round"
                            fill="none"
                            animate={{
                              opacity: [0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
                              scaleY: [0.6, 0.6, 1, 1, 0.6, 0.6, 1, 1, 0.6, 0.6],
                            }}
                            transition={{
                              duration: 3.2,
                              times: [0, 0.17, 0.21, 0.34, 0.38, 0.65, 0.69, 0.75, 0.79, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          />
                        </g>

                        {/* Right eye (center 413, 398.5) */}
                        <g transform="translate(413 398.5) rotate(6.96)">
                          <motion.g
                            animate={{
                              scaleY: [1, 1, 0.08, 0.08, 1, 1, 0.08, 0.08, 1, 1],
                              opacity: [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
                            }}
                            transition={{
                              duration: 3.2,
                              times: [0, 0.17, 0.21, 0.34, 0.38, 0.65, 0.69, 0.75, 0.79, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          >
                            <ellipse cx="0" cy="0" rx="17" ry="17.5" fill="#805347" />
                            <ellipse cx="-5" cy="-6" rx="4.5" ry="4" fill="#fff6f0" opacity="0.6" />
                          </motion.g>
                          <motion.path
                            d="M -18 5 Q 0 -14 18 5"
                            stroke="#795144"
                            strokeWidth="7.5"
                            strokeLinecap="round"
                            fill="none"
                            animate={{
                              opacity: [0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
                              scaleY: [0.6, 0.6, 1, 1, 0.6, 0.6, 1, 1, 0.6, 0.6],
                            }}
                            transition={{
                              duration: 3.2,
                              times: [0, 0.17, 0.21, 0.34, 0.38, 0.65, 0.69, 0.75, 0.79, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          />
                        </g>

                        {/* Nose & animated smile (center 318, 408) */}
                        <g transform="translate(318 408) rotate(6.96)">
                          {/* Cute soft brown nose */}
                          <path
                            d="M -10 -12 Q 0 -15 10 -12 Q 11 -6 0 -2 Q -11 -6 -10 -12 Z"
                            fill="#7b5147"
                          />
                          <line
                            x1="0"
                            y1="-4"
                            x2="0"
                            y2="3"
                            stroke="#795144"
                            strokeWidth="5.5"
                            strokeLinecap="round"
                          />

                          {/* Sweet closed :3 smile on landings */}
                          <motion.path
                            d="M -30 4 Q -15 21 0 3 Q 15 21 30 4"
                            stroke="#795144"
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                            animate={{
                              opacity: [1, 0, 1, 0, 1],
                              scaleX: [1, 0.92, 1, 0.92, 1],
                            }}
                            transition={{
                              duration: 1.6,
                              times: [0, 0.25, 0.5, 0.75, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          />

                          {/* Cheerful open rosy smile on airborne hop peaks */}
                          <motion.g
                            animate={{
                              opacity: [0, 1, 0, 1, 0],
                              scaleY: [0.18, 1.05, 0.18, 1.05, 0.18],
                              scaleX: [0.85, 1.04, 0.85, 1.04, 0.85],
                            }}
                            transition={{
                              duration: 1.6,
                              times: [0, 0.25, 0.5, 0.75, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          >
                            <path
                              d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z"
                              fill="#c96f80"
                            />
                            <g clipPath="url(#bunny-open-smile-clip)">
                              <ellipse cx="0" cy="23" rx="15" ry="9" fill="#f7b2c1" />
                            </g>
                            <path
                              d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z"
                              stroke="#795144"
                              strokeWidth="5.5"
                              strokeLinejoin="round"
                              fill="none"
                            />
                          </motion.g>
                        </g>
                      </svg>
                    </div>
                  </motion.div>

                  <motion.div
                    aria-hidden="true"
                    animate={{
                      x: [-8, 0, 8, 0, -8],
                      scaleX: [0.9, 0.66, 0.9, 0.66, 0.9],
                      opacity: [0.36, 0.14, 0.36, 0.14, 0.36],
                    }}
                    transition={{
                      duration: 1.6,
                      times: [0, 0.25, 0.5, 0.75, 1],
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="relative z-10 w-32 h-3.5 rounded-full bg-[#7c5ce0]/45 dark:bg-[#2a1959]/65 blur-[5px] -mt-2"
                  />

                  {/* Soft landing glow halo + flanking flowers resting seamlessly on the continuous cloud land */}
                  <BunnyCloudPedestal className="w-[330px] sm:w-[390px] -mt-24 relative z-0" />
                </motion.div>
              </div>

              {/* Bottom 3-Card Hero Strip: Interactive Diary, Gentle Reminder & Sleep Sanctuary */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch mt-4 lg:mt-6">
                {/* Interactive Try-Me Mini Diary Card */}
                <div className="lg:col-span-6 dm-card rounded-3xl p-4 sm:p-5 bg-[var(--dm-cream)]/92 dark:bg-[#231942]/82 backdrop-blur-md space-y-3 relative flex flex-col justify-between">
                  <WashiTape tone="sage" className="absolute -top-2 right-8 rotate-2" />
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-hand text-2xl font-bold text-[var(--dm-accent)] leading-none">
                        Interactive Diary Card
                      </p>
                      <p className="text-xs text-[var(--dm-text-muted)] mt-1">
                        Tap a habit below to watch your flower bloom &amp; score rise
                      </p>
                    </div>
                    <BloomingFlowerProgress percent={bloomPercent} size={64} className="shrink-0" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {previewHabits.map((h) => {
                      const IconEl = h.kind === 'move' ? Footprints : h.kind === 'water' ? Droplets : Flower2;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            const nextDone = !h.done;
                            setPreviewHabits((prev) =>
                              prev.map((item) => (item.id === h.id ? { ...item, done: nextDone } : item))
                            );
                          }}
                          className={`rounded-2xl px-2.5 py-2 border text-left transition-all cursor-pointer flex items-center justify-between gap-1.5 ${
                            h.done
                              ? 'dm-sage-tint border-[#b5dfc8] dark:border-[#86cead]/35'
                              : 'bg-[var(--dm-surface)]/80 border-[var(--dm-border)] hover:border-[var(--dm-accent)]/45'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-[var(--dm-surface)] flex items-center justify-center shrink-0 text-[var(--dm-accent)]">
                              <IconEl className="w-3 h-3" />
                            </span>
                            <span className="text-[11px] font-medium text-[var(--dm-text)] truncate">{h.title}</span>
                          </div>
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              h.done
                                ? 'bg-[var(--dm-sage)] border-[var(--dm-sage)] text-white'
                                : 'border-[var(--dm-border-strong)]'
                            }`}
                          >
                            {h.done && <Check className="w-2.5 h-2.5 stroke-[2.8]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[var(--dm-border)] text-xs text-[var(--dm-text-muted)]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Heart className="w-3.5 h-3.5 text-[var(--dm-blush)] fill-[var(--dm-blush)]" />
                      Daily Rhythm: <strong className="tabular-nums text-[var(--dm-text)]">{liveScore}/100</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewBreathing((b) => !b)}
                      className="inline-flex items-center gap-1.5 text-[var(--dm-accent)] font-medium hover:underline cursor-pointer"
                    >
                      <Wind className="w-3.5 h-3.5" />
                      {previewBreathing ? 'Breathing softly...' : 'Try 2-min Calm Breath'}
                    </button>
                  </div>
                </div>

                {/* Today's Gentle Reminder */}
                <StickyNote
                  title="Today's Gentle Reminder"
                  tone="cream"
                  className="lg:col-span-3 rounded-3xl p-5 bg-[var(--dm-cream)]/92 dark:bg-[#231942]/82 backdrop-blur-md border border-[var(--dm-border)] flex flex-col justify-center"
                >
                  Small calm steps bloom into lasting habits. Brew warm tea, check off one block, and rest when night falls.
                </StickyNote>

                {/* Sleep Sanctuary */}
                <div className="lg:col-span-3 dm-card rounded-3xl p-5 bg-[var(--dm-cream)]/92 dark:bg-[#231942]/82 backdrop-blur-md relative overflow-hidden flex items-center justify-between gap-2">
                  <div className="space-y-1.5 min-w-0 relative z-10">
                    <p className="text-xs font-semibold text-[var(--dm-accent)]">Sleep Sanctuary</p>
                    <p className="font-display text-2xl font-bold tabular-nums text-[var(--dm-text)]">7h 32m</p>
                    <p className="text-xs text-[var(--dm-sage)] font-medium">
                      85% sleep consistency
                    </p>
                  </div>
                  <DreamyCloudMoon className="w-24 h-20 shrink-0 opacity-95 -mr-1" />
                </div>
              </div>
            </div>
          </section>

          {/* 01. Theme & Personalization Gallery */}
          <section id="themes" className="bg-[var(--dm-surface)]/55">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <p className="font-hand text-xl font-bold text-[var(--dm-accent)]">01. Themes &amp; Journal Moods</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold" style={{ textWrap: 'balance' }}>
                    Pastel lavender daylight &amp; cozy starry night theme.
                  </h2>
                  <p className="text-sm text-[var(--dm-text-muted)]">
                    DayMate opens in airy cream-lavender stationery tones and lets you switch anytime to a soothing plum-lavender night journal.
                  </p>
                </div>
                <ThemeSwitcher theme={theme} onChange={setTheme} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Editorial Palette Illustration */}
                <div className="lg:col-span-5 dm-card rounded-3xl overflow-hidden flex flex-col bg-[var(--dm-cream)] dark:bg-[var(--dm-surface)]">
                  <div className="aspect-[4/3] w-full overflow-hidden border-b border-[var(--dm-border)]">
                    <img
                      src="/src/assets/images/themes_stationery_palette_1798620774448.jpg"
                      alt="Side by side comparison of pastel lavender daylight journal and dark lavender night journal"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-1.5">
                    <p className="font-hand text-xl font-bold text-[var(--dm-text)]">Two Crafted Journal Editions</p>
                    <p className="text-xs text-[var(--dm-text-muted)] leading-relaxed">
                      Every card, paper grid, button, and chart adapts automatically so reading stays crisp both morning and midnight.
                    </p>
                  </div>
                </div>

                {/* Light & Dark Interactive Theme Gallery Cards */}
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="rounded-3xl border border-[#e3d7fb] bg-[#fcf9ff] text-[#2c2242] p-6 space-y-5 relative overflow-hidden shadow-sm flex flex-col justify-between">
                    <WashiTape tone="lavender" className="absolute -top-2 right-8 rotate-2" />
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sun className="w-4 h-4 text-amber-500" />
                          <span className="font-display font-semibold text-sm">Pastel Daylight</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTheme('light')}
                          className="text-xs font-semibold text-[#8b74eb] hover:underline cursor-pointer"
                        >
                          Use Pastel Day
                        </button>
                      </div>
                      <p className="font-hand text-xl text-[#695d84]">
                        Soft lilac, baby pink, warm cream grid paper, and gentle sage leaves.
                      </p>
                    </div>
                    <div className="rounded-2xl dm-hero-gradient text-white p-4 flex items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs text-white/85">Morning Bloom</p>
                        <p className="font-display font-bold text-2xl tabular-nums">85%</p>
                        <p className="text-[11px] text-white/85">5 habits blossomed</p>
                      </div>
                      <CircularProgress percent={85} size={74} strokeWidth={8} variant="hero" />
                    </div>
                  </div>

                  <div className="rounded-3xl border border-[#3a2d62] bg-[#130f22] text-[#f5f0ff] p-6 space-y-5 relative overflow-hidden shadow-lg flex flex-col justify-between">
                    <WashiTape tone="blush" className="absolute -top-2 right-8 -rotate-2" />
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Moon className="w-4 h-4 text-[#a792ff]" />
                          <span className="font-display font-semibold text-sm">Lavender Night</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTheme('dark')}
                          className="text-xs font-semibold text-[#a792ff] hover:underline cursor-pointer"
                        >
                          Use Lavender Night
                        </button>
                      </div>
                      <p className="font-hand text-xl text-[#beb3dc]">
                        Twilight plum-violet paper with softly glowing pastel stars and crescent moon.
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#3a2d62] bg-[#1d1734] p-4 flex items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs text-[#beb3dc]">Night Wind-Down</p>
                        <p className="font-display font-semibold text-base text-white">7h 45m Rest</p>
                        <p className="text-[11px] text-[#86cead]">Quiet hours at 10:30 PM</p>
                      </div>
                      <DreamyCloudMoon className="w-24 h-16 shrink-0" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 02. Cozy Journal & Self-Care Spaces Bento */}
          <section id="pillars" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8 relative">
            <div className="flex items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="font-hand text-xl font-bold text-[var(--dm-accent)]">02. Every Page in Your Diary</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold" style={{ textWrap: 'balance' }}>
                  Crafted like your favorite stationery planner
                </h2>
              </div>
              <PressedLavenderSprig className="hidden md:block w-16 h-20 opacity-80" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Planner Scrapbook Feature Card */}
              <Card className="md:col-span-7 p-0 overflow-hidden dm-card-lift flex flex-col sm:flex-row">
                <div className="sm:w-5/12 aspect-[4/3] sm:aspect-auto overflow-hidden border-b sm:border-b-0 sm:border-r border-[var(--dm-border)] bg-[var(--dm-bg-subtle)]">
                  <img
                    src="/src/assets/images/planner_lavender_scrapbook_1798620773396.jpg"
                    alt="Overhead flat-lay of lavender grid-paper scrapbook planner"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="sm:w-7/12 p-5 sm:p-6 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <span className="w-10 h-10 rounded-2xl bg-[var(--dm-accent-soft)] text-[var(--dm-accent)] flex items-center justify-center">
                      <CalendarIcon className="w-5 h-5" />
                    </span>
                    <h3 className="font-display text-lg font-semibold">Scrapbook Planner &amp; Routines</h3>
                    <p className="text-sm text-[var(--dm-text-muted)]">
                      Daily timelines, pastel monthly calendars, washi-tape notes, and gentle schedule overlap checks with one-tap tomorrow recovery.
                    </p>
                  </div>
                  <p className="text-xs text-[var(--dm-text-soft)]">
                    Daily Grid · Weekly View · Monthly Lavender Calendar
                  </p>
                </div>
              </Card>

              {/* Flower-Based Habit Progress */}
              <Card className="md:col-span-5 dm-lavender-tint dm-card-lift flex items-center justify-between gap-4">
                <div className="space-y-2.5">
                  <SatinBow className="w-8 h-5" tone="lavender" />
                  <h3 className="font-display text-lg font-semibold">Blooming Routine &amp; Habits</h3>
                  <p className="text-sm text-[var(--dm-text-muted)]">
                    Watch petals unfold with every finished routine block and daily habit check—warm encouragement without harsh streak guilt.
                  </p>
                </div>
                <BloomingFlowerProgress percent={100} size={108} label="Full Bloom" className="shrink-0" />
              </Card>

              {/* Wellness Botanicals Card */}
              <Card className="md:col-span-4 p-0 overflow-hidden dm-card-lift flex flex-col">
                <div className="aspect-[4/3] w-full overflow-hidden border-b border-[var(--dm-border)] bg-[var(--dm-sage-soft)]">
                  <img
                    src="/src/assets/images/wellness_pastel_botanical_1798620774961.jpg"
                    alt="Pastel glass water carafe, lotus blossom, and herbal tea on dot paper"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <h3 className="font-display text-base font-semibold">Botanical Wellness &amp; Cycle Care</h3>
                  <p className="text-xs text-[var(--dm-text-muted)] leading-relaxed">
                    Track hydration glasses, mood check-ins, workouts, skincare, and an optional private Women&apos;s Wellness corner.
                  </p>
                </div>
              </Card>

              {/* Reminders & Scrapbook Photos */}
              <Card className="md:col-span-4 space-y-4 dm-card-lift dm-blush-tint">
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-2xl bg-[var(--dm-surface)] text-[var(--dm-blush)] flex items-center justify-center shadow-xs">
                    <Camera className="w-5 h-5" />
                  </span>
                  <PastelButterfly className="w-8 h-7" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-display text-lg font-semibold">Scrapbook Photo Memories</h3>
                  <p className="text-sm text-[var(--dm-text-muted)]">
                    Snap Polaroid-style completion photos of peaceful walks, tidy desks, or cozy tea breaks with handwritten captions.
                  </p>
                </div>
                <div className="pt-2 border-t border-[#f3cde0] dark:border-[#f59bc4]/20 flex items-center gap-2 text-xs text-[var(--dm-text-muted)]">
                  <Bell className="w-3.5 h-3.5 text-[var(--dm-blush)]" />
                  <span>Soft audio chimes · Quiet hours protection</span>
                </div>
              </Card>

              {/* Sleep Sanctuary Card */}
              <Card className="md:col-span-4 space-y-4 dm-card-lift relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-2xl bg-[var(--dm-accent-soft)] text-[var(--dm-accent)] flex items-center justify-center">
                    <Moon className="w-5 h-5" />
                  </span>
                  <DreamyCloudMoon className="w-28 h-16 -mr-2 -mt-2" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-display text-lg font-semibold">Moonlit Sleep &amp; Focus Timer</h3>
                  <p className="text-sm text-[var(--dm-text-muted)]">
                    Log evening rest beside drifting clouds and twinkling stars, plus serene Pomodoro study blocks with gentle 7-day charts.
                  </p>
                </div>
              </Card>
            </div>
          </section>

          {/* 03. Starter Routine Explorer */}
          <section id="templates" className="border-t border-[var(--dm-border)] bg-[var(--dm-surface)]/45">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="font-hand text-xl font-bold text-[var(--dm-accent)]">03. Cozy Starter Pages</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold mt-0.5">
                    Pick a gentle rhythm that fits your day
                  </h2>
                </div>
                <Button onClick={() => enterDemoMode(false)}>
                  Try Workspace Live
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>

              <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)] w-fit max-w-full">
                {ROUTINE_TEMPLATES.map((tpl) => {
                  const active = tpl.id === selectedTemplateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setSelectedTemplateId(tpl.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs'
                          : 'text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
                      }`}
                    >
                      {tpl.audience}
                    </button>
                  );
                })}
              </div>

              <Card className="space-y-4 bg-[var(--dm-cream)]/90 dark:bg-[var(--dm-surface)] relative">
                <WashiTape tone="lavender" className="absolute -top-2 left-8 -rotate-1" />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--dm-border)]">
                  <div>
                    <h3 className="font-display text-lg font-semibold">{activeTemplate.name}</h3>
                    <p className="text-xs text-[var(--dm-text-muted)]">{activeTemplate.summary}</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[var(--dm-accent)]">
                    {activeTemplate.activities.length} gentle blocks
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {activeTemplate.activities.map((item) => (
                    <div
                      key={`${activeTemplate.id}_${item.title}`}
                      className="p-3.5 rounded-2xl bg-[var(--dm-surface)] border border-[var(--dm-border)] space-y-1"
                    >
                      <p className="text-xs font-mono tabular-nums text-[var(--dm-accent)]">
                        {formatTime12(item.startTime)} – {formatTime12(item.endTime)}
                      </p>
                      <p className="font-medium text-sm text-[var(--dm-text)]">{item.title}</p>
                      <p className="text-xs text-[var(--dm-text-muted)]">{item.description}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </section>

          {/* Cozy Pastel Stationery Footer */}
          <footer className="border-t border-[var(--dm-border)] bg-[var(--dm-cream)]/90 dark:bg-[var(--dm-surface)]/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--dm-text-muted)]">
              <div className="flex items-center gap-3">
                <DayMateLogo size={28} />
                <span className="font-hand text-lg text-[var(--dm-text-muted)]">
                  Your peaceful lavender self-care journal
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <PWAInstallButton compact />
                <button type="button" onClick={() => enterDemoMode(false)} className="hover:text-[var(--dm-text)] cursor-pointer">
                  Live Demo
                </button>
                <button type="button" onClick={() => setScreen('login')} className="hover:text-[var(--dm-text)] cursor-pointer">
                  Log In
                </button>
                <button type="button" onClick={() => setScreen('signup')} className="hover:text-[var(--dm-text)] cursor-pointer">
                  Create Account
                </button>
              </div>
            </div>
          </footer>
        </main>
      ) : (
        /* Focused Auth Forms (Login / Sign Up / Forgot / Reset) */
        <main className="flex-1 flex flex-col px-4 sm:px-6 py-6 lg:py-8 overflow-x-clip">
          <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setError(null);
                setNotice(null);
                if (screen === 'forgot' || screen === 'reset') {
                  setScreen('login');
                } else {
                  setScreen('welcome');
                }
              }}
            >
              <ArrowLeft className="w-4 h-4" />
              {screen === 'forgot' || screen === 'reset' ? 'Back to Log In' : 'Back'}
            </Button>

            <button
              type="button"
              onClick={() => enterDemoMode(false)}
              className="text-xs font-medium text-[var(--dm-accent)] hover:underline cursor-pointer"
            >
              Explore Interactive Demo instead
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center w-full py-24 sm:py-28">
            <div className="relative max-w-lg w-full">
              <PeekingLoginBunny side={peekSide} />
              <PeekingBunnyPaws side={peekSide} />
              <Card className="relative z-10 overflow-visible flex flex-col justify-center p-6 sm:p-8 bg-[var(--dm-cream)] dark:bg-[var(--dm-surface)]">
                  <WashiTape tone="lavender" className="absolute -top-2 left-8 -rotate-2" />
                  <PressedLavenderSprig className="absolute -bottom-3 -right-2 w-20 h-24 opacity-40 pointer-events-none" />

                  {screen === 'login' && (
                    <form onSubmit={handleLogin} className="space-y-4 relative z-10">
                      <div>
                        <p className="font-hand text-xl font-bold text-[var(--dm-accent)]">Welcome back</p>
                        <h2 className="font-display text-2xl font-bold">Open your DayMate diary</h2>
                        <p className="text-xs text-[var(--dm-text-muted)] mt-1">Sign in to sync your routine and progress.</p>
                      </div>

                      <Button type="button" variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={busy}>
                        <ShieldCheck className="w-4 h-4" />
                        Continue with Google
                      </Button>

                      <div className="flex items-center gap-3 text-xs text-[var(--dm-text-soft)]">
                        <span className="h-px flex-1 bg-[var(--dm-border)]" />
                        <span>or use email</span>
                        <span className="h-px flex-1 bg-[var(--dm-border)]" />
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium mb-1">Email address</label>
                          <div className="relative">
                            <Mail className="w-4 h-4 absolute left-3 top-3 text-[var(--dm-text-soft)]" />
                            <Input
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@example.com"
                              className="pl-9"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-medium">Password</label>
                            <button
                              type="button"
                              onClick={() => setScreen('forgot')}
                              className="text-xs text-[var(--dm-accent)] hover:underline cursor-pointer"
                            >
                              Forgot password?
                            </button>
                          </div>
                          <div className="relative">
                            <Lock className="w-4 h-4 absolute left-3 top-3 text-[var(--dm-text-soft)]" />
                            <Input
                              type={showPassword ? 'text' : 'password'}
                              required
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Enter your password"
                              className="pl-9 pr-10"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-3 top-2.5 text-[var(--dm-text-soft)] hover:text-[var(--dm-text)] cursor-pointer"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      </div>

                      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                      {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400">{notice}</p>}
                      {providerHelp && (
                        <div className="rounded-2xl border border-[var(--dm-border-strong)] bg-[var(--dm-bg-subtle)] p-3 text-xs text-[var(--dm-text-muted)] space-y-1">
                          <p className="font-medium text-[var(--dm-text)]">Enable Email/Password in Firebase Console:</p>
                          <p>Open Firebase Console → Authentication → Sign-in method → Enable Email/Password.</p>
                        </div>
                      )}

                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy ? 'Signing in...' : 'Log In'}
                        <ArrowRight className="w-4 h-4" />
                      </Button>

                      <p className="text-xs text-center text-[var(--dm-text-muted)]">
                        New to DayMate?{' '}
                        <button type="button" onClick={() => setScreen('signup')} className="text-[var(--dm-accent)] font-medium hover:underline cursor-pointer">
                          Create an account
                        </button>
                      </p>
                    </form>
                  )}

                  {screen === 'signup' && (
                    <form onSubmit={handleSignUp} className="space-y-3.5 relative z-10">
                      <div>
                        <p className="font-hand text-xl font-bold text-[var(--dm-accent)]">Fresh journal page</p>
                        <h2 className="font-display text-2xl font-bold">Create your account</h2>
                        <p className="text-xs text-[var(--dm-text-muted)] mt-1">Start organizing your daily rhythm in seconds.</p>
                      </div>

                      <Button type="button" variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={busy}>
                        <ShieldCheck className="w-4 h-4" />
                        Sign up with Google
                      </Button>

                      <div className="flex items-center gap-3 text-xs text-[var(--dm-text-soft)]">
                        <span className="h-px flex-1 bg-[var(--dm-border)]" />
                        <span>or register with email</span>
                        <span className="h-px flex-1 bg-[var(--dm-border)]" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">Full name</label>
                        <div className="relative">
                          <UserIcon className="w-4 h-4 absolute left-3 top-3 text-[var(--dm-text-soft)]" />
                          <Input
                            type="text"
                            required
                            maxLength={100}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Alex Morgan"
                            className="pl-9"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">Email address</label>
                        <div className="relative">
                          <Mail className="w-4 h-4 absolute left-3 top-3 text-[var(--dm-text-soft)]" />
                          <Input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="pl-9"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium mb-1">Password</label>
                          <Input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="8+ chars, letter & num"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium mb-1">Confirm password</label>
                          <Input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Repeat password"
                          />
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2 text-xs text-[var(--dm-text-muted)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showPassword}
                          onChange={(e) => setShowPassword(e.target.checked)}
                          className="rounded"
                        />
                        Show passwords
                      </label>

                      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                      {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400">{notice}</p>}
                      {providerHelp && (
                        <div className="rounded-2xl border border-[var(--dm-border-strong)] bg-[var(--dm-bg-subtle)] p-3 text-xs text-[var(--dm-text-muted)] space-y-1">
                          <p className="font-medium text-[var(--dm-text)]">Enable Email/Password in Firebase Console:</p>
                          <p>Open Firebase Console → Authentication → Sign-in method → Enable Email/Password.</p>
                        </div>
                      )}

                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy ? 'Creating account...' : 'Create Account'}
                      </Button>

                      <p className="text-xs text-center text-[var(--dm-text-muted)]">
                        Already have an account?{' '}
                        <button type="button" onClick={() => setScreen('login')} className="text-[var(--dm-accent)] font-medium hover:underline cursor-pointer">
                          Log in
                        </button>
                      </p>
                    </form>
                  )}

                  {screen === 'forgot' && (
                    <form onSubmit={handleForgotPassword} className="space-y-4 relative z-10">
                      <div>
                        <h2 className="font-display text-2xl font-bold">Recover password</h2>
                        <p className="text-xs text-[var(--dm-text-muted)] mt-1">
                          Enter your registered email and we&apos;ll send a secure reset link.
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Email address</label>
                        <Input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                        />
                      </div>
                      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                      {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400">{notice}</p>}
                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy ? 'Sending link...' : 'Send Reset Email'}
                      </Button>
                      <div className="flex items-center justify-between text-xs">
                        <button type="button" onClick={() => setScreen('login')} className="text-[var(--dm-accent)] hover:underline cursor-pointer">
                          Back to Login
                        </button>
                        <button type="button" onClick={() => setScreen('reset')} className="text-[var(--dm-text-muted)] hover:underline cursor-pointer">
                          Have a reset code?
                        </button>
                      </div>
                    </form>
                  )}

                  {screen === 'reset' && (
                    <form onSubmit={handleConfirmReset} className="space-y-4 relative z-10">
                      <div>
                        <h2 className="font-display text-2xl font-bold">Set a new password</h2>
                        <p className="text-xs text-[var(--dm-text-muted)] mt-1">
                          Enter the verification code from your reset link and choose a new password.
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Reset code</label>
                        <Input
                          type="text"
                          required
                          value={resetCode}
                          onChange={(e) => setResetCode(e.target.value)}
                          placeholder="Paste reset code from email link"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">New password</label>
                        <Input
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="8+ chars, letter & number"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Confirm new password</label>
                        <Input
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repeat new password"
                        />
                      </div>
                      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                      {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400">{notice}</p>}
                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy ? 'Updating...' : 'Reset Password'}
                      </Button>
                      <button type="button" onClick={() => setScreen('login')} className="text-xs text-[var(--dm-accent)] hover:underline cursor-pointer">
                        Back to Login
                      </button>
                    </form>
                  )}
                </Card>
            </div>
          </div>
        </main>
      )}

      {/* Mobile Floating Icon-Only Navigation Pill */}
      <nav
        className="md:hidden fixed bottom-4 inset-x-4 z-30 flex justify-center pointer-events-none"
        aria-label="Mobile landing navigation"
      >
        <div className="pointer-events-auto h-14 px-7 rounded-full bg-white/96 dark:bg-[#19122e]/95 border border-[var(--dm-border)] shadow-[0_10px_30px_-6px_rgba(139,116,235,0.28)] flex items-center gap-7">
          <a
            href="#welcome"
            title="Home"
            aria-label="Home"
            onClick={(e) => {
              e.preventDefault();
              setScreen('welcome');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="p-2 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
          >
            <Home className="w-5 h-5 stroke-[1.8]" />
          </a>
          <a
            href="#templates"
            title="Routines & Planner"
            aria-label="Routines & Planner"
            onClick={() => setScreen('welcome')}
            className="p-2 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
          >
            <CalendarIcon className="w-5 h-5 stroke-[1.8]" />
          </a>
          <button
            type="button"
            title="Log In"
            aria-label="Log In"
            onClick={() => setScreen('login')}
            className="p-2 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors cursor-pointer"
          >
            <UserIcon className="w-5 h-5 stroke-[1.8]" />
          </button>
          <a
            href="#themes"
            title="Themes"
            aria-label="Themes"
            onClick={() => setScreen('welcome')}
            className="p-2 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
          >
            <Settings className="w-5 h-5 stroke-[1.8]" />
          </a>
        </div>
      </nav>
    </div>
  );
};

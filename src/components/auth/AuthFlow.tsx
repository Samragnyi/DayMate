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
import {
  Activity,
  ArrowRight,
  Bell,
  Calendar as CalendarIcon,
  Camera,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Target,
  Timer,
  User as UserIcon,
} from 'lucide-react';
import { auth, googleProvider } from '../../lib/firebase';
import { isValidEmail, validatePassword } from '../../lib/validation';
import { ROUTINE_TEMPLATES } from '../../lib/templates';
import { formatTime12 } from '../../lib/utils';
import { useDayMate } from '../../context/DayMateContext';
import { DayMateLogo, BotanicalCornerAccent } from '../DayMateLogo';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { PWAInstallButton } from '../PWAInstallButton';
import { Button, Card, CircularProgress, Input } from '../ui/Primitives';

type AuthScreen = 'welcome' | 'login' | 'signup' | 'forgot' | 'reset';

export const AuthFlow: React.FC = () => {
  const { user, theme, setTheme, isDarkActive, logout, enterDemoMode } = useDayMate();

  const [screen, setScreen] = useState<AuthScreen>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'resetPassword' && params.get('oobCode')) {
      return 'reset';
    }
    return 'welcome';
  });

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

  // Email verification gate for newly created email/password accounts
  if (user && !user.emailVerified) {
    return (
      <div className="min-h-screen bg-[var(--dm-bg)] dm-ambient-light dark:dm-ambient-dark flex flex-col">
        <header className="flex items-center justify-between gap-6 px-6 py-4 max-w-6xl w-full mx-auto">
          <DayMateLogo />
          <div className="flex items-center gap-3">
            <ThemeSwitcher theme={theme} onChange={setTheme} compact />
            <Button variant="ghost" size="sm" onClick={logout}>Sign Out</Button>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="max-w-md w-full space-y-5 text-center">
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
        </main>
      </div>
    );
  }

  const heroImage = isDarkActive
    ? '/src/assets/images/daymate_welcome_dark_1796657484977.jpg'
    : '/src/assets/images/daymate_welcome_light_1796657483470.jpg';

  const activeTemplate = ROUTINE_TEMPLATES.find((t) => t.id === selectedTemplateId) || ROUTINE_TEMPLATES[0];

  return (
    <div className="min-h-screen bg-[var(--dm-bg)] dm-ambient-light dark:dm-ambient-dark flex flex-col">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[var(--dm-border)]/80 bg-[var(--dm-bg)]/85 backdrop-blur-md">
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

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--dm-text-muted)]" aria-label="Landing navigation">
            <a
              href="#pillars"
              onClick={() => setScreen('welcome')}
              className="hover:text-[var(--dm-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#templates"
              onClick={() => setScreen('welcome')}
              className="hover:text-[var(--dm-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Routines
            </a>
            <a
              href="#themes"
              onClick={() => setScreen('welcome')}
              className="hover:text-[var(--dm-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Themes
            </a>
            <button
              type="button"
              onClick={() => setScreen('login')}
              className="hover:text-[var(--dm-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Log In
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              size="sm"
              onClick={() => (screen === 'welcome' ? enterDemoMode(false) : setScreen('signup'))}
            >
              {screen === 'welcome' ? 'Explore Live Demo' : 'Create Account'}
            </Button>
          </div>
        </div>
      </header>

      {screen === 'welcome' ? (
        <main className="flex-1">
          {/* Hero Section */}
          <section id="welcome" className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 lg:pt-14 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-medium tracking-wide text-[var(--dm-accent)]">
                      DayMate · Your Personal Life Management Companion
                    </p>
                    <ThemeSwitcher theme={theme} onChange={setTheme} compact />
                  </div>

                  <h1
                    className="font-display font-bold tracking-tight text-[var(--dm-text)] leading-[1.08]"
                    style={{ fontSize: 'clamp(2.2rem, 4vw, 3.35rem)', textWrap: 'balance' }}
                  >
                    Organize your daily rhythm without overwhelm.
                  </h1>

                  <p className="text-base text-[var(--dm-text-muted)] leading-relaxed max-w-xl">
                    Built for students, professionals, homemakers, and anyone rebuilding consistency.
                    Bring routines, smart reminders, wellness, focus timers, and personal photo milestones into one calm workspace.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Button size="lg" onClick={() => enterDemoMode(false)}>
                      <Compass className="w-4 h-4" />
                      Explore Live Workspace
                    </Button>
                    <Button size="lg" variant="outline" onClick={handleGoogleSignIn} disabled={busy}>
                      <ShieldCheck className="w-4 h-4" />
                      Continue with Google
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--dm-text-muted)] pt-1">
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
                      Preview Onboarding Flow
                    </button>
                  </div>

                  {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                </div>

                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[var(--dm-border)]">
                  <div>
                    <p className="font-mono text-xl font-bold tabular-nums text-[var(--dm-text)]">14 Views</p>
                    <p className="text-xs text-[var(--dm-text-muted)] mt-0.5">Complete daily flow</p>
                  </div>
                  <div>
                    <p className="font-mono text-xl font-bold tabular-nums text-[var(--dm-text)]">Light &amp; Dark</p>
                    <p className="text-xs text-[var(--dm-text-muted)] mt-0.5">Synced theme system</p>
                  </div>
                  <div>
                    <p className="font-mono text-xl font-bold tabular-nums text-[var(--dm-text)]">Private</p>
                    <p className="text-xs text-[var(--dm-text-muted)] mt-0.5">User-isolated records</p>
                  </div>
                </div>
              </div>

              {/* Right Focal Hero Card */}
              <div className="lg:col-span-6 flex flex-col">
                <div className="relative flex-1 min-h-[360px] rounded-3xl overflow-hidden border border-[var(--dm-border)] bg-[var(--dm-surface)] shadow-sm">
                  <img
                    src={heroImage}
                    alt="DayMate peaceful workspace"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs text-purple-200 font-medium">Today&apos;s Rhythm Snapshot</p>
                        <p className="font-display text-xl sm:text-2xl font-bold mt-0.5">
                          Morning Walk · Deep Focus · Hydration
                        </p>
                      </div>
                      <div className="bg-white/15 backdrop-blur-md rounded-2xl px-3.5 py-2 text-right shrink-0">
                        <p className="font-mono text-lg font-bold tabular-nums">71%</p>
                        <p className="text-[11px] text-purple-100">Daily pace</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 text-xs">
                      <div className="rounded-xl bg-white/12 backdrop-blur-md p-3">
                        <p className="text-purple-200">07:00 AM</p>
                        <p className="font-medium mt-0.5 truncate">Morning Park Walk</p>
                      </div>
                      <div className="rounded-xl bg-white/12 backdrop-blur-md p-3">
                        <p className="text-purple-200">09:30 AM</p>
                        <p className="font-medium mt-0.5 truncate">Deep Work Block</p>
                      </div>
                      <div className="rounded-xl bg-white/12 backdrop-blur-md p-3">
                        <p className="text-purple-200">06:15 PM</p>
                        <p className="font-medium mt-0.5 truncate">Evening Yoga</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 01. Dual Theme Showcase */}
          <section id="themes" className="border-t border-[var(--dm-border)] bg-[var(--dm-surface)]/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <p className="text-xs font-medium text-[var(--dm-accent)]">01. Dual-Theme Craft</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold" style={{ textWrap: 'balance' }}>
                    Peaceful botanical daylight. Luminous midnight focus.
                  </h2>
                  <p className="text-sm text-[var(--dm-text-muted)]">
                    Switch seamlessly between Light Mode, Dark Mode, or System Default—your preference persists across every screen and session.
                  </p>
                </div>
                <ThemeSwitcher theme={theme} onChange={setTheme} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Light Mode Preview Card */}
                <div className="rounded-3xl border border-[#eae5f5] bg-[#faf9fc] text-[#1c192b] p-6 space-y-5 relative overflow-hidden shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sun className="w-4 h-4 text-[#7c5dfa]" />
                      <span className="font-display font-semibold text-sm">Light Mode · Soft Lavender &amp; Calm</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTheme('light')}
                      className="text-xs font-medium text-[#7c5dfa] hover:underline cursor-pointer"
                    >
                      Activate Light
                    </button>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#eae5f5] p-5 flex items-center gap-5 shadow-xs">
                    <CircularProgress percent={82} size={86} strokeWidth={8} />
                    <div className="space-y-1">
                      <p className="text-xs text-[#655f7b]">Good morning, Maya</p>
                      <p className="font-display font-semibold text-base">5 of 6 morning habits done</p>
                      <p className="text-xs text-[#8e88a6]">Water 1,500 ml · 7.5h sleep</p>
                    </div>
                  </div>
                </div>

                {/* Dark Mode Preview Card */}
                <div className="rounded-3xl border border-[#232d4d] bg-[#070a14] text-[#f3f5fc] p-6 space-y-5 relative overflow-hidden shadow-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Moon className="w-4 h-4 text-[#38bdf8]" />
                      <span className="font-display font-semibold text-sm">Dark Mode · Deep Navy &amp; Violet Glass</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTheme('dark')}
                      className="text-xs font-medium text-[#38bdf8] hover:underline cursor-pointer"
                    >
                      Activate Dark
                    </button>
                  </div>
                  <div
                    className="rounded-2xl border border-[#232d4d] p-5 flex items-center gap-5"
                    style={{ background: 'linear-gradient(145deg, rgba(22, 30, 54, 0.92), rgba(14, 19, 36, 0.94))' }}
                  >
                    <CircularProgress percent={82} size={86} strokeWidth={8} />
                    <div className="space-y-1">
                      <p className="text-xs text-[#9ea9cc]">Evening Focus Sanctuary</p>
                      <p className="font-display font-semibold text-base">Pomodoro 25:00 · Study Block</p>
                      <p className="text-xs text-[#6f7ca3]">Quiet hours begin at 10:30 PM</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 02. Core Capabilities Bento */}
          <section id="pillars" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-8">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-medium text-[var(--dm-accent)]">02. Whole-Life Platform</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold" style={{ textWrap: 'balance' }}>
                Everything needed to follow through on your day
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <Card className="md:col-span-7 space-y-3 relative overflow-hidden">
                <BotanicalCornerAccent className="absolute -top-4 -right-4 w-40 h-32" />
                <Clock className="w-5 h-5 text-[var(--dm-accent)]" />
                <h3 className="font-display text-lg font-semibold">Adaptive Daily Routines &amp; Calendar</h3>
                <p className="text-sm text-[var(--dm-text-muted)] max-w-xl">
                  Build weekday, weekend, or custom schedules with automatic time-overlap detection, pause controls, and one-tap recovery to move missed blocks to tomorrow.
                </p>
                <p className="text-xs text-[var(--dm-text-soft)]">
                  Daily Timeline · Weekly Grid · Monthly Category Overview
                </p>
              </Card>

              <Card className="md:col-span-5 space-y-3">
                <Bell className="w-5 h-5 text-amber-500" />
                <h3 className="font-display text-lg font-semibold">Smart Reminders &amp; Quiet Hours</h3>
                <p className="text-sm text-[var(--dm-text-muted)]">
                  Custom messages, synthesized Web Audio tones, 5m/10m/15m/custom snooze, and quiet hours that respect your sleep window.
                </p>
                <p className="text-xs text-[var(--dm-text-soft)]">
                  In-App Reminder Center · Browser Alerts
                </p>
              </Card>

              <Card className="md:col-span-4 space-y-3">
                <Activity className="w-5 h-5 text-[var(--dm-sky)]" />
                <h3 className="font-display text-lg font-semibold">Wellness &amp; Opt-In Cycle Log</h3>
                <p className="text-sm text-[var(--dm-text-muted)]">
                  Track water glasses, self-logged sleep consistency, workouts, skincare, personal medication reminders, and strictly private optional Women&apos;s Wellness.
                </p>
              </Card>

              <Card className="md:col-span-4 space-y-3">
                <Camera className="w-5 h-5 text-[var(--dm-blush)]" />
                <h3 className="font-display text-lg font-semibold">Photo Proof &amp; Achievements</h3>
                <p className="text-sm text-[var(--dm-text-muted)]">
                  Capture private personal completion photos of walks, study sessions, or meals with captions, monthly recaps, and voluntary sharing.
                </p>
              </Card>

              <Card className="md:col-span-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-[var(--dm-accent)]" />
                  <Timer className="w-5 h-5 text-emerald-500" />
                </div>
                <h3 className="font-display text-lg font-semibold">Goals, Focus Timer &amp; Analytics</h3>
                <p className="text-sm text-[var(--dm-text-muted)]">
                  Pair supportive non-guilting habit streaks and distraction-free Pomodoro sprints with 7-day &amp; 30-day charts and CSV export.
                </p>
              </Card>
            </div>
          </section>

          {/* 03. Interactive Starter Routine Explorer */}
          <section id="templates" className="border-t border-[var(--dm-border)] bg-[var(--dm-surface)]/40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[var(--dm-accent)]">03. Starter Templates</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                    Customizable rhythms for every lifestyle
                  </h2>
                </div>
                <Button onClick={() => enterDemoMode(false)}>
                  Try This Workspace Live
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

              <Card className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--dm-border)]">
                  <div>
                    <h3 className="font-display text-lg font-semibold">{activeTemplate.name}</h3>
                    <p className="text-xs text-[var(--dm-text-muted)]">{activeTemplate.summary}</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[var(--dm-accent)]">
                    {activeTemplate.activities.length} customizable blocks
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {activeTemplate.activities.map((item) => (
                    <div key={`${activeTemplate.id}_${item.title}`} className="p-3.5 rounded-xl bg-[var(--dm-bg-subtle)] space-y-1">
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

          {/* Quiet Footer */}
          <footer className="border-t border-[var(--dm-border)] bg-[var(--dm-surface)]/70">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--dm-text-muted)]">
              <div className="flex items-center gap-4">
                <DayMateLogo size={28} />
                <span>Your Personal Life Management Companion</span>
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
        <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 lg:py-12">
          <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Visual Showcase */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-6">
              <div className="relative flex-1 min-h-[280px] overflow-hidden rounded-3xl border border-[var(--dm-border)] bg-[var(--dm-surface)] shadow-sm">
                <img
                  src={heroImage}
                  alt="DayMate peaceful workspace"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
                  <p className="text-xs font-medium tracking-wide text-purple-200 mb-1.5">
                    Routines · Reminders · Wellness · Focus
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight max-w-lg" style={{ textWrap: 'balance' }}>
                    Plan Your Day. Build Your Habits. Become Your Better Self.
                  </h1>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 px-1 text-xs text-[var(--dm-text-muted)]">
                <button
                  type="button"
                  onClick={() => setScreen('welcome')}
                  className="hover:text-[var(--dm-text)] hover:underline cursor-pointer"
                >
                  ← Back to Overview
                </button>
                <button
                  type="button"
                  onClick={() => enterDemoMode(false)}
                  className="text-[var(--dm-accent)] font-medium hover:underline cursor-pointer"
                >
                  Explore Interactive Demo instead
                </button>
              </div>
            </div>

            {/* Right Auth Card */}
            <div className="lg:col-span-6 flex flex-col">
              <Card className="relative overflow-hidden flex-1 flex flex-col justify-center p-6 sm:p-8">
                <BotanicalCornerAccent className="absolute -top-3 -right-3 w-36 h-28" />

                {screen === 'login' && (
                  <form onSubmit={handleLogin} className="space-y-4 relative z-10">
                    <div>
                      <h2 className="font-display text-2xl font-bold">Welcome back</h2>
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
                      <div className="rounded-xl border border-[var(--dm-border-strong)] bg-[var(--dm-bg-subtle)] p-3 text-xs text-[var(--dm-text-muted)] space-y-1">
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
                      <div className="rounded-xl border border-[var(--dm-border-strong)] bg-[var(--dm-bg-subtle)] p-3 text-xs text-[var(--dm-text-muted)] space-y-1">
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
    </div>
  );
};

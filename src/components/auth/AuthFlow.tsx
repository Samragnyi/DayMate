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
import { motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar as CalendarIcon,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Droplets,
  Eye,
  EyeOff,
  Flame,
  Flower2,
  Footprints,
  Heart,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Timer,
  User as UserIcon,
  Wind,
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
  const [previewHabits, setPreviewHabits] = useState([
    { id: 'h1', title: 'Move your body', subtitle: '30+ active minutes', streak: 12, done: true, kind: 'move' as const },
    { id: 'h2', title: 'Drink water', subtitle: '8 glasses today', streak: 5, done: true, kind: 'water' as const },
    { id: 'h3', title: 'Mindful breathing', subtitle: '5 calm minutes', streak: 3, done: false, kind: 'mindful' as const },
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
        <main className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="max-w-md w-full space-y-3">
            <div className="flex justify-start">
              <Button variant="outline" size="sm" onClick={logout} className="rounded-xl">
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            </div>
            <Card className="w-full space-y-5 text-center">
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
              href="#welcome"
              onClick={(e) => {
                e.preventDefault();
                setScreen('welcome');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-[var(--dm-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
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
            <ThemeSwitcher theme={theme} onChange={setTheme} compact />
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
          <section id="welcome" className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 lg:pt-12 lg:pb-18">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              {/* Left Copy & CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5 flex flex-col justify-center gap-5"
              >
                <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--dm-accent)]">
                  <Sparkles className="w-4 h-4 dm-pulse-soft" />
                  <span>DayMate · Calm Daily Rhythm &amp; Wellness</span>
                </div>

                <h1
                  className="font-display font-bold tracking-tight text-[var(--dm-text)] leading-[1.08]"
                  style={{ fontSize: 'clamp(2.15rem, 3.8vw, 3.25rem)', textWrap: 'balance' }}
                >
                  Organize your daily rhythm without overwhelm.
                </h1>

                <p className="text-base text-[var(--dm-text-muted)] leading-relaxed max-w-xl">
                  Plan gentle routines, build supportive habits, track hydration &amp; sleep, and celebrate personal milestones inside one soft, calming workspace.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button size="lg" onClick={() => enterDemoMode(false)} className="rounded-2xl shadow-md">
                    <Compass className="w-4 h-4" />
                    Explore Live Workspace
                  </Button>
                  <Button size="lg" variant="outline" onClick={handleGoogleSignIn} disabled={busy} className="rounded-2xl">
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
                    Preview Onboarding
                  </button>
                </div>

                {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
              </motion.div>

              {/* Right Cute Animated Pastel Showcase (interactive preview matching the 3 reference panels) */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7 relative space-y-4"
              >
                {/* Top Greeting + Daily Rhythm Score Hero Card */}
                <div className="dm-card rounded-3xl p-4 sm:p-5 space-y-4 relative overflow-hidden">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--dm-text-muted)]">Good morning ✨</p>
                      <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--dm-text)]">
                        Here&apos;s your daily overview
                      </h2>
                    </div>
                    <motion.div
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden border-2 border-[var(--dm-border)] bg-[var(--dm-bg-subtle)] shadow-sm shrink-0"
                    >
                      <img
                        src="/src/assets/images/daymate_overview_avatar_1798534659580.jpg"
                        alt="DayMate wellness companion"
                        className="w-full h-full object-cover"
                      />
                    </motion.div>
                  </div>

                  {/* Periwinkle Score Card */}
                  {(() => {
                    const doneCount = previewHabits.filter((h) => h.done).length;
                    const liveScore = 65 + Math.round((doneCount / previewHabits.length) * 35);
                    return (
                      <div className="rounded-2xl dm-hero-gradient text-white p-4 sm:p-5 flex items-center justify-between gap-4 relative overflow-hidden">
                        <div className="space-y-1 relative z-10">
                          <p className="text-xs text-white/80">Daily Rhythm Score</p>
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-display text-3xl sm:text-4xl font-bold tabular-nums">{liveScore}</span>
                            <span className="text-xs text-white/75">/ 100</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs font-medium text-white/95">
                            <span className="w-2 h-2 rounded-full bg-[#7CE555]" />
                            <span>{liveScore >= 85 ? 'Excellent' : 'On track'} · Tap habits below!</span>
                          </div>
                        </div>
                        <div className="relative z-10 shrink-0">
                          <CircularProgress
                            percent={liveScore}
                            size={92}
                            strokeWidth={9}
                            variant="hero"
                            centerNode={
                              <motion.div
                                animate={{ scale: [1, 1.12, 1] }}
                                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                                className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"
                              >
                                <Heart className="w-5 h-5 text-white fill-white" />
                              </motion.div>
                            }
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Bottom 2-Column Cute Interactive Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Left: Interactive Cute Habits List */}
                  <div className="dm-card rounded-3xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="font-display text-sm font-bold text-[var(--dm-text)]">Today&apos;s habits</span>
                      <span className="text-[11px] font-mono tabular-nums text-[var(--dm-text-muted)]">
                        {previewHabits.filter((h) => h.done).length}/{previewHabits.length} done
                      </span>
                    </div>

                    <div className="space-y-2">
                      {previewHabits.map((h) => {
                        const iconBg =
                          h.kind === 'move'
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-500'
                            : h.kind === 'water'
                            ? 'bg-sky-50 dark:bg-sky-500/15 text-sky-500'
                            : 'bg-pink-50 dark:bg-pink-500/15 text-pink-500';
                        const IconEl =
                          h.kind === 'move' ? Footprints : h.kind === 'water' ? Droplets : Flower2;
                        return (
                          <motion.button
                            key={h.id}
                            type="button"
                            whileTap={{ scale: 0.97 }}
                            onClick={() =>
                              setPreviewHabits((prev) =>
                                prev.map((item) => (item.id === h.id ? { ...item, done: !item.done } : item))
                              )
                            }
                            className="w-full rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-surface-elevated)] px-3 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer hover:border-[var(--dm-accent)]/40 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
                                <IconEl className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="font-display text-xs font-semibold text-[var(--dm-text)] truncate">
                                  {h.title}
                                </p>
                                <p className="text-[11px] text-[var(--dm-text-muted)] truncate">{h.subtitle}</p>
                              </div>
                            </div>

                            <motion.span
                              animate={h.done ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                              transition={{ duration: 0.25 }}
                              className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                                h.done
                                  ? 'bg-emerald-500 border-emerald-500 text-white'
                                  : 'border-[var(--dm-border-strong)]'
                              }`}
                            >
                              {h.done && <Check className="w-4 h-4 stroke-[2.5]" />}
                            </motion.span>
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Mini Emerald Streak Strip */}
                    <div className="pt-1.5 flex items-center justify-between border-t border-[var(--dm-border)]">
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        <Flame className="w-4 h-4 text-amber-500 fill-amber-400" />
                        <span className="tabular-nums">12 days</span>
                      </div>
                      <div className="flex items-end gap-1 h-5">
                        {[45, 70, 55, 80, 65, 95, 85].map((pct, idx) => (
                          <span
                            key={idx}
                            className="w-1.5 rounded-full bg-emerald-400"
                            style={{ height: `${pct}%` }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Animated Mindful Moment + Sleep Rest Stack */}
                  <div className="flex flex-col gap-4">
                    <div className="rounded-3xl dm-lavender-tint p-4 flex items-center justify-between gap-3 flex-1">
                      <div className="space-y-2 min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--dm-accent)]">
                          <Wind className="w-3.5 h-3.5" />
                          <span>Mindful Moment</span>
                        </div>
                        <p className="font-display text-sm font-bold text-[var(--dm-text)] leading-snug">
                          {previewBreathing ? 'Breathe in... softly out' : 'Take a 2-min breathing break'}
                        </p>
                        <button
                          type="button"
                          onClick={() => setPreviewBreathing((b) => !b)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--dm-accent)] text-white text-xs font-medium cursor-pointer hover:bg-[var(--dm-accent-hover)] transition-colors"
                        >
                          {previewBreathing ? 'Calm Breathing Active' : 'Start'}
                        </button>
                      </div>
                      <motion.div
                        animate={previewBreathing ? { scale: [1, 1.09, 1] } : { y: [0, -4, 0] }}
                        transition={{ duration: previewBreathing ? 4 : 5.2, repeat: Infinity, ease: 'easeInOut' }}
                        className="w-24 h-24 rounded-2xl overflow-hidden border border-[var(--dm-border)]/70 shrink-0 bg-[#f2eefd]"
                      >
                        <img
                          src="/src/assets/images/mindful_moment_lavender_1798534659663.jpg"
                          alt="Mindful breathing illustration"
                          className="w-full h-full object-cover"
                        />
                      </motion.div>
                    </div>

                    <div className="dm-card rounded-3xl p-4 flex items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--dm-accent)]">
                          <Moon className="w-3.5 h-3.5 dm-twinkle" />
                          <span>Sleep &amp; Rest</span>
                        </div>
                        <p className="font-display text-lg font-bold tabular-nums text-[var(--dm-text)]">7h 32m</p>
                        <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          85% sleep consistency
                        </p>
                      </div>
                      <div className="w-20 h-16 rounded-2xl overflow-hidden border border-[var(--dm-border)] shrink-0 bg-[#f2eefd]">
                        <img
                          src="/src/assets/images/sleep_rest_lavender_1798534658742.jpg"
                          alt="Peaceful sleep illustration"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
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
                    Switch seamlessly between Light Mode and Dark Mode—your preference persists across every screen and session.
                  </p>
                </div>
                <ThemeSwitcher theme={theme} onChange={setTheme} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Light Mode Preview Card */}
                <div className="rounded-3xl border border-[#ebe6f7] bg-[#faf9fe] text-[#1b182e] p-6 space-y-5 relative overflow-hidden shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sun className="w-4 h-4 text-[#7462ee]" />
                      <span className="font-display font-semibold text-sm">Light Mode · Soft Lavender &amp; Periwinkle</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTheme('light')}
                      className="text-xs font-medium text-[#7462ee] hover:underline cursor-pointer"
                    >
                      Activate Light
                    </button>
                  </div>
                  <div className="rounded-2xl dm-hero-gradient text-white p-5 flex items-center justify-between gap-4 shadow-md">
                    <div className="space-y-1">
                      <p className="text-xs text-white/80">Daily Rhythm Score</p>
                      <p className="font-display font-bold text-2xl tabular-nums">
                        85 <span className="text-xs font-normal text-white/75">/ 100</span>
                      </p>
                      <p className="text-xs text-white/85">5 of 6 morning habits done</p>
                    </div>
                    <CircularProgress percent={85} size={82} strokeWidth={8} variant="hero" />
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
              <Card className="md:col-span-7 space-y-3 relative overflow-hidden dm-card-lift">
                <BotanicalCornerAccent className="absolute -top-4 -right-4 w-40 h-32" />
                <span className="w-11 h-11 rounded-full bg-violet-100 dark:bg-violet-500/20 text-[var(--dm-accent)] flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </span>
                <h3 className="font-display text-lg font-semibold">Adaptive Daily Routines &amp; Calendar</h3>
                <p className="text-sm text-[var(--dm-text-muted)] max-w-xl">
                  Build weekday, weekend, or custom schedules with automatic time-overlap detection, pause controls, and one-tap recovery to move missed blocks to tomorrow.
                </p>
                <p className="text-xs text-[var(--dm-text-soft)]">
                  Daily Timeline · Weekly Grid · Monthly Category Overview
                </p>
              </Card>

              <Card className="md:col-span-5 space-y-3 dm-card-lift">
                <span className="w-11 h-11 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-500 flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </span>
                <h3 className="font-display text-lg font-semibold">Smart Reminders &amp; Quiet Hours</h3>
                <p className="text-sm text-[var(--dm-text-muted)]">
                  Custom messages, synthesized Web Audio tones, 5m/10m/15m/custom snooze, and quiet hours that respect your sleep window.
                </p>
                <p className="text-xs text-[var(--dm-text-soft)]">
                  In-App Reminder Center · Browser Alerts
                </p>
              </Card>

              <Card className="md:col-span-4 space-y-3 dm-card-lift">
                <span className="w-11 h-11 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-500 flex items-center justify-center">
                  <Activity className="w-5 h-5" />
                </span>
                <h3 className="font-display text-lg font-semibold">Wellness &amp; Opt-In Cycle Log</h3>
                <p className="text-sm text-[var(--dm-text-muted)]">
                  Track water glasses, self-logged sleep consistency, workouts, skincare, personal medication reminders, and strictly private optional Women&apos;s Wellness.
                </p>
              </Card>

              <Card className="md:col-span-4 space-y-3 dm-card-lift">
                <span className="w-11 h-11 rounded-full bg-pink-100 dark:bg-pink-500/20 text-pink-500 flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </span>
                <h3 className="font-display text-lg font-semibold">Photo Proof &amp; Achievements</h3>
                <p className="text-sm text-[var(--dm-text-muted)]">
                  Capture private personal completion photos of walks, study sessions, or meals with captions, monthly recaps, and voluntary sharing.
                </p>
              </Card>

              <Card className="md:col-span-4 space-y-3 dm-card-lift">
                <span className="w-11 h-11 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-500 flex items-center justify-center">
                  <Target className="w-5 h-5" />
                </span>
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
        <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-6 lg:py-10">
          <div className="max-w-6xl w-full space-y-4">
            <div className="flex items-center justify-start">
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
                className="rounded-xl"
              >
                <ArrowLeft className="w-4 h-4" />
                {screen === 'forgot' || screen === 'reset' ? 'Back to Log In' : 'Back'}
              </Button>
            </div>

            <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Left Visual Showcase */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-4">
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

                <div className="flex items-center justify-end gap-4 px-1 text-xs text-[var(--dm-text-muted)]">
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
          </div>
        </main>
      )}
    </div>
  );
};

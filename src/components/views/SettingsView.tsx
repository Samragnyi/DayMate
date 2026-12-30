import React, { useMemo, useState } from 'react';
import { deleteUser } from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import {
  Bell,
  Download,
  Globe,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Send,
  Shield,
  Smartphone,
  Sun,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { db, hasVapidKeyConfigured } from '../../lib/firebase';
import { resolveUserTimeZone } from '../../lib/reminderEngine';
import { cn, downloadTextFile } from '../../lib/utils';
import type { DateFormatOption, ReminderSound, ThemeMode } from '../../types/daymate';
import { PressedLavenderSprig, SatinBow, SparkleCluster, WashiTape } from '../stationery/StationeryDecor';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { Button, Card, Input, Modal, Select } from '../ui/Primitives';

const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

const THEME_GALLERY_CARDS: Array<{
  mode: ThemeMode;
  title: string;
  subtitle: string;
  swatches: string[];
  icon: React.FC<{ className?: string }>;
  cardTone: string;
}> = [
  {
    mode: 'light',
    title: 'Pastel Lavender Daylight',
    subtitle: 'Warm cream paper, soft lilac gradients, baby pink & sage stationery accents.',
    swatches: ['#FCF9FF', '#8B74EB', '#F7B8D6', '#8ED1AE', '#FFFDF7'],
    icon: Sun,
    cardTone: 'dm-lavender-tint',
  },
  {
    mode: 'dark',
    title: 'Lavender Night Owl',
    subtitle: 'Deep twilight violet ink, glowing periwinkle highlights, and cozy starry contrast.',
    swatches: ['#130F22', '#A792FF', '#F59BC4', '#86CEAD', '#201939'],
    icon: Moon,
    cardTone: 'dm-blush-tint',
  },
  {
    mode: 'system',
    title: 'Follow Device Rhythm',
    subtitle: 'Automatically glides from pastel morning pages to night owl lavender after sunset.',
    swatches: ['#EFE8FE', '#8B74EB', '#201939', '#A792FF', '#EDF8F2'],
    icon: Monitor,
    cardTone: 'dm-sage-tint',
  },
];

export const SettingsView: React.FC = () => {
  const {
    user,
    isDemoMode,
    resetDemoData,
    exitDemoMode,
    profile,
    theme,
    setTheme,
    pushTokens,
    pushStatusMessage,
    missedReminders,
    sendTestNotification,
    enablePushNotifications,
    disablePushNotifications,
    saveProfile,
    exportAllUserData,
    deleteAllUserData,
    logout,
  } = useDayMate();

  const activePushDevices = pushTokens.filter((t) => t.enabled).length;
  const vapidConfigured = hasVapidKeyConfigured();
  const activeTimeZone = resolveUserTimeZone(profile?.timezone);
  const timezoneChoices = useMemo(() => Array.from(new Set([activeTimeZone, ...COMMON_TIMEZONES])), [activeTimeZone]);

  const [policyModal, setPolicyModal] = useState<'help' | 'terms' | 'privacy' | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [testNotice, setTestNotice] = useState<{ ok: boolean; detail: string } | null>(null);

  const handleExport = async () => {
    const json = await exportAllUserData();
    downloadTextFile(`daymate-backup-${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json');
    setStatusMsg('Your personal DayMate backup file has been downloaded.');
  };

  const handleDeleteData = async () => {
    if (!window.confirm('Delete all your routines, tasks, goals, habits, wellness logs, and photos? This cannot be undone.')) {
      return;
    }
    await deleteAllUserData();
    setStatusMsg('All DayMate activity records have been cleared.');
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    if (!window.confirm('Permanently delete your DayMate account and all saved data? This cannot be undone.')) {
      return;
    }
    setErrorMsg(null);
    try {
      await deleteAllUserData();
      await deleteDoc(doc(db, 'users', user.uid));
      await deleteUser(user);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message.includes('requires-recent-login')
          ? 'For security, please log out and sign back in right before deleting your account.'
          : err instanceof Error
          ? err.message
          : 'Could not delete account.'
      );
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="font-hand text-2xl text-[var(--dm-accent)] leading-none">Stationery Studio</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">Themes, Settings &amp; Privacy</h1>
          <p className="text-sm text-[var(--dm-text-muted)]">
            Personalize your diary mood palette, notification quiet hours, privacy controls, and backup archive.
          </p>
        </div>
        <ThemeSwitcher theme={theme} onChange={setTheme} />
      </div>

      {/* Theme & Personalization Gallery */}
      <Card className="relative overflow-visible space-y-5">
        <WashiTape tone="lavender" className="absolute -top-2 left-8 -rotate-2" />
        <WashiTape tone="blush" className="hidden sm:block absolute -top-2 right-12 rotate-2" />
        <SparkleCluster className="hidden sm:block absolute right-4 top-4 w-10 h-10 opacity-75" />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-5 rounded-2xl overflow-hidden border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)] shadow-xs">
            <img
              src="/src/assets/images/themes_stationery_palette_1798620774448.jpg"
              alt="DayMate pastel lavender daylight journal beside twilight lavender night journal"
              referrerPolicy="no-referrer"
              className="w-full h-48 object-cover"
            />
          </div>
          <div className="md:col-span-7 space-y-2.5">
            <div className="flex items-center gap-2">
              <SatinBow className="w-7 h-5 shrink-0" tone="lavender" />
              <span className="font-hand text-2xl font-bold text-[var(--dm-accent)]">Theme &amp; Mood Gallery</span>
            </div>
            <h2 className="font-display text-lg font-semibold">Pick the journal atmosphere that matches your day</h2>
            <p className="text-xs sm:text-sm text-[var(--dm-text-muted)] leading-relaxed">
              DayMate opens in soft pastel lavender daylight by default—blending cream dot-grid paper, lilac accents, baby pink highlights, and sage leaves—or switches effortlessly into twilight lavender night mode.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <Palette className="w-4 h-4 text-[var(--dm-accent)]" />
              <span className="text-xs text-[var(--dm-text-muted)]">Active mode:</span>
              <span className="text-xs font-semibold capitalize text-[var(--dm-text)]">{theme}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {THEME_GALLERY_CARDS.map((card) => {
            const Icon = card.icon;
            const active = theme === card.mode;
            return (
              <button
                key={card.mode}
                type="button"
                onClick={() => setTheme(card.mode)}
                className={cn(
                  'text-left rounded-2xl p-4 transition-all cursor-pointer dm-card-lift relative',
                  card.cardTone,
                  active
                    ? 'ring-2 ring-[var(--dm-accent)] shadow-md'
                    : 'opacity-90 hover:opacity-100'
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="w-9 h-9 rounded-xl bg-[var(--dm-surface)]/85 border border-[var(--dm-border)] flex items-center justify-center text-[var(--dm-accent)]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-hand text-base font-bold text-[var(--dm-accent)]">
                    {active ? 'Active' : 'Select'}
                  </span>
                </div>
                <h3 className="font-display font-semibold text-sm text-[var(--dm-text)]">{card.title}</h3>
                <p className="text-xs text-[var(--dm-text-muted)] mt-1 leading-relaxed">{card.subtitle}</p>
                <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-[var(--dm-border)]/70">
                  {card.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="w-4 h-4 rounded-full border border-white/70 dark:border-black/30 shadow-xs"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Notification Preferences */}
      <Card className="relative overflow-hidden space-y-4">
        <PressedLavenderSprig className="hidden sm:block absolute -right-4 -bottom-6 w-24 h-28 opacity-35" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[var(--dm-accent-soft)] text-[var(--dm-accent)] flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold">Notification &amp; Sound Preferences</h2>
              <p className="text-xs text-[var(--dm-text-muted)]">Gentle chimes, quiet hours, and timezone sync</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              const res = await sendTestNotification();
              setTestNotice(res);
            }}
          >
            <Send className="w-3.5 h-3.5" />
            Send Test Notification
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
          <div>
            <label className="block text-xs font-medium mb-1">Default reminder tone</label>
            <Select
              value={profile?.reminderSound || 'chime'}
              onChange={(e) => saveProfile({ reminderSound: e.target.value as ReminderSound })}
            >
              <option value="chime">Warm Chime</option>
              <option value="bell">Clear Bell</option>
              <option value="soft">Soft Tone</option>
              <option value="none">Silent</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Quiet hours start</label>
            <Input
              type="time"
              value={profile?.quietHoursStart || '22:30'}
              onChange={(e) => saveProfile({ quietHoursStart: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Quiet hours end</label>
            <Input
              type="time"
              value={profile?.quietHoursEnd || '06:30'}
              onChange={(e) => saveProfile({ quietHoursEnd: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Time zone (DST-aware)</label>
            <Select
              value={activeTimeZone}
              onChange={(e) => saveProfile({ timezone: e.target.value })}
            >
              {timezoneChoices.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <p className="text-xs text-[var(--dm-text-muted)] flex items-center gap-1.5 relative z-10">
          <Globe className="w-3.5 h-3.5 text-[var(--dm-accent)] shrink-0" />
          <span>
            Active schedule timezone: <strong className="text-[var(--dm-text)]">{activeTimeZone}</strong>. Daylight Saving Time transitions are handled automatically.
          </span>
        </p>

        {testNotice && (
          <div
            className={cn(
              'p-3 rounded-2xl text-xs border relative z-10',
              testNotice.ok
                ? 'border-[var(--dm-sage)]/40 bg-[var(--dm-sage-soft)] text-[var(--dm-sage)]'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300'
            )}
          >
            {testNotice.detail}
          </div>
        )}

        <div className="space-y-2.5 relative z-10">
          <label className="flex items-center gap-2.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={profile?.browserNotifications ?? false}
              onChange={async (e) => {
                if (e.target.checked) {
                  await enablePushNotifications();
                } else {
                  await disablePushNotifications();
                }
              }}
            />
            <span>Allow browser &amp; background push alerts when supported</span>
          </label>
          <p className="text-xs text-[var(--dm-text-muted)]">
            Registered push devices: <span className="font-mono font-semibold text-[var(--dm-text)]">{activePushDevices}</span>
            {' · '}
            {vapidConfigured
              ? 'Background FCM web push configured'
              : 'Set VITE_FIREBASE_VAPID_KEY to enable background FCM web push'}
            {missedReminders.length > 0 && ` · ${missedReminders.length} missed alert(s) in Reminder Center`}
          </p>
          {pushStatusMessage && <p className="text-xs text-[var(--dm-accent)]">{pushStatusMessage}</p>}

          {pushTokens.length > 0 && (
            <div className="pt-2 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--dm-text-soft)]">
                Registered Devices
              </p>
              <div className="space-y-1.5">
                {pushTokens.map((pt) => (
                  <div
                    key={pt.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)] text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Smartphone className="w-3.5 h-3.5 text-[var(--dm-accent)] shrink-0" />
                      <span className="uppercase font-mono text-[11px] font-semibold">{pt.platform}</span>
                      <span className="text-[var(--dm-text-muted)] truncate">
                        {pt.userAgent ? pt.userAgent.slice(0, 64) : 'Browser device'}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'text-[11px] font-medium shrink-0',
                        pt.enabled ? 'text-[var(--dm-sage)]' : 'text-[var(--dm-text-soft)]'
                      )}
                    >
                      {pt.enabled ? 'Active' : 'Paused'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* General */}
      <Card className="dm-cream-tint space-y-4">
        <h2 className="font-display text-base font-semibold">General Formatting</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Date format</label>
            <Select
              value={profile?.dateFormat || 'MM/DD/YYYY'}
              onChange={(e) => saveProfile({ dateFormat: e.target.value as DateFormatOption })}
            >
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Language</label>
            <Select
              value={profile?.language || 'English'}
              onChange={(e) => saveProfile({ language: e.target.value })}
            >
              <option value="English">English</option>
              <option value="Spanish">Spanish</option>
              <option value="French">French</option>
              <option value="Hindi">Hindi</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Privacy & Data Control */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[var(--dm-sage-soft)] text-[var(--dm-sage)] flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          <h2 className="font-display text-base font-semibold">Privacy &amp; Data Control</h2>
        </div>

        <div className="space-y-2.5 text-xs">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={profile?.privateProfile ?? true}
              onChange={(e) => saveProfile({ privateProfile: e.target.checked })}
            />
            <span>Keep profile and personal photo proofs strictly private</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={profile?.womensWellnessEnabled ?? false}
              onChange={(e) => saveProfile({ womensWellnessEnabled: e.target.checked })}
            />
            <span>Enable optional Women&apos;s Wellness &amp; Cycle Tracker</span>
          </label>
        </div>

        {statusMsg && <p className="text-xs text-[var(--dm-sage)] font-medium">{statusMsg}</p>}
        {errorMsg && <p className="text-xs text-red-600 dark:text-red-400">{errorMsg}</p>}

        <div className="flex flex-wrap gap-2.5 pt-3 border-t border-[var(--dm-border)]">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="w-4 h-4" />
            Export My Data (JSON)
          </Button>
          <Button variant="outline" size="sm" onClick={handleDeleteData}>
            <Trash2 className="w-4 h-4 text-amber-500" />
            Delete All Records
          </Button>
          {isDemoMode && !user ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  resetDemoData();
                  setStatusMsg('Demo workspace restored to initial sample data.');
                }}
              >
                <RotateCcw className="w-4 h-4" />
                Reset Demo Data
              </Button>
              <Button size="sm" onClick={exitDemoMode}>
                <UserPlus className="w-4 h-4" />
                Create Free Account
              </Button>
            </>
          ) : (
            <Button variant="danger" size="sm" onClick={handleDeleteAccount}>
              <Trash2 className="w-4 h-4" />
              Delete Account
            </Button>
          )}
        </div>
      </Card>

      {/* Help, Terms, Privacy */}
      <Card className="dm-lavender-tint flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4 text-xs font-medium text-[var(--dm-accent)]">
          <button type="button" onClick={() => setPolicyModal('help')} className="hover:underline cursor-pointer">
            Help &amp; Support
          </button>
          <button type="button" onClick={() => setPolicyModal('terms')} className="hover:underline cursor-pointer">
            Terms of Service
          </button>
          <button type="button" onClick={() => setPolicyModal('privacy')} className="hover:underline cursor-pointer">
            Privacy Policy
          </button>
        </div>
        <Button variant="ghost" size="sm" onClick={logout}>
          {isDemoMode && !user ? 'Exit Demo' : 'Log Out'}
        </Button>
      </Card>

      <Modal
        open={!!policyModal}
        onClose={() => setPolicyModal(null)}
        title={
          policyModal === 'help'
            ? 'Help & Support'
            : policyModal === 'terms'
            ? 'DayMate Terms of Service'
            : 'DayMate Privacy Policy'
        }
      >
        <div className="space-y-3 text-sm text-[var(--dm-text-muted)] leading-relaxed">
          {policyModal === 'help' && (
            <>
              <p>
                DayMate keeps your routines, tasks, goals, wellness logs, and photos synchronized to your private account.
              </p>
              <p>
                For best reminder reliability on mobile or desktop, install DayMate as a Progressive Web App using the Install button in the navigation bar and allow notifications.
              </p>
            </>
          )}
          {policyModal === 'terms' && (
            <p>
              DayMate is a personal productivity and wellness companion. Wellness insights, sleep records, and cycle estimates are informational tools and do not constitute medical advice or diagnosis.
            </p>
          )}
          {policyModal === 'privacy' && (
            <p>
              Your personal records, uploaded completion photos, and optional Women&apos;s Wellness logs are strictly isolated to your authenticated user account. DayMate does not sell personal data or display ads. You can export or delete your data anytime from Settings.
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
};

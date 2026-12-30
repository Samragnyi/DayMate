import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, LogOut, Save } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { resolveUserTimeZone } from '../../lib/reminderEngine';
import { CompanionMascot } from '../stationery/CompanionMascot';
import { SatinBow, SparkleCluster, WashiTape } from '../stationery/StationeryDecor';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { Button, Card, Input, Select } from '../ui/Primitives';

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

export const ProfileView: React.FC = () => {
  const { profile, user, isDemoMode, theme, setTheme, saveProfile, uploadProfileAvatar, logout } = useDayMate();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState(profile?.name || '');
  const [preferredName, setPreferredName] = useState(profile?.preferredName || '');
  const [photoUrl, setPhotoUrl] = useState(profile?.photoUrl || '');
  const [language, setLanguage] = useState(profile?.language || 'English');
  const [timezone, setTimezone] = useState(profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [wakeUpTime, setWakeUpTime] = useState(profile?.wakeUpTime || '06:30');
  const [bedtime, setBedtime] = useState(profile?.bedtime || '22:30');
  const [workSchedule, setWorkSchedule] = useState(profile?.workSchedule || '');
  const [mealTimes, setMealTimes] = useState(profile?.mealTimes || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarNotice, setAvatarNotice] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name || '');
    setPreferredName(profile.preferredName || '');
    setPhotoUrl(profile.photoUrl || '');
    setLanguage(profile.language || 'English');
    setTimezone(profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone);
    setWakeUpTime(profile.wakeUpTime || '06:30');
    setBedtime(profile.bedtime || '22:30');
    setWorkSchedule(profile.workSchedule || '');
    setMealTimes(profile.mealTimes || '');
  }, [profile]);

  const resolvedTz = resolveUserTimeZone(timezone);
  const timezoneChoices = useMemo(() => Array.from(new Set([resolvedTz, ...COMMON_TIMEZONES])), [resolvedTz]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPhoto = photoUrl.trim();
    const validPhotoUrl =
      !trimmedPhoto ||
      trimmedPhoto.startsWith('https://') ||
      trimmedPhoto.startsWith('http://') ||
      trimmedPhoto.startsWith('local://') ||
      trimmedPhoto.startsWith('/')
        ? trimmedPhoto
        : '';
    if (trimmedPhoto && !validPhotoUrl) {
      setAvatarError('Profile image URL must start with https:// or http://.');
      return;
    }
    setAvatarError(null);
    await saveProfile({
      name,
      preferredName,
      photoUrl: validPhotoUrl,
      language,
      timezone: resolveUserTimeZone(timezone),
      wakeUpTime,
      bedtime,
      workSchedule,
      mealTimes,
      theme,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    setAvatarNotice(null);
    setUploadingAvatar(true);
    try {
      const res = await uploadProfileAvatar(file);
      if (res.photoUrl) setPhotoUrl(res.photoUrl);
      if (res.storageWarning) {
        setAvatarError(res.storageWarning);
      } else {
        setAvatarNotice('Profile photo uploaded.');
      }
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Could not upload profile photo.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-hand text-2xl text-[var(--dm-accent)] leading-none">Personal Diary Card</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">My Profile</h1>
          <p className="text-sm text-[var(--dm-text-muted)]">
            Manage your personal preferences, routine anchors, and cozy theme settings.
          </p>
        </div>
        <Button variant="outline" onClick={logout}>
          <LogOut className="w-4 h-4" />
          {isDemoMode && !user ? 'Exit Demo' : 'Log Out'}
        </Button>
      </div>

      <Card className="dm-lavender-tint p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <CompanionMascot
          compact
          mood="joy"
          customNote={`Keeping ${preferredName || name || 'your'} rhythm centered around ${wakeUpTime} – ${bedtime}.`}
        />
        <ThemeSwitcher theme={theme} onChange={setTheme} />
      </Card>

      <Card className="relative overflow-visible">
        <WashiTape tone="blush" className="absolute -top-2 left-8 -rotate-2" />
        <SparkleCluster className="hidden sm:block absolute right-4 top-4 w-10 h-10 opacity-70" />

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--dm-border)]">
            <div className="flex items-center gap-4">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={name}
                  referrerPolicy="no-referrer"
                  className="w-18 h-18 rounded-3xl object-cover border-2 border-[var(--dm-border-strong)] shadow-xs"
                />
              ) : (
                <div className="w-18 h-18 rounded-3xl bg-[var(--dm-accent-soft)] text-[var(--dm-accent)] border-2 border-[var(--dm-border-strong)] flex items-center justify-center font-hand text-3xl font-bold">
                  {(preferredName || name || 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-display font-semibold text-base">{preferredName || name}</p>
                  <SatinBow className="w-6 h-4" tone="blush" />
                </div>
                <p className="text-xs text-[var(--dm-text-muted)]">
                  {user?.email || (isDemoMode ? `${profile?.email || 'demo@daymate.app'} · Demo Preview` : '')}
                </p>
                {avatarNotice && <p className="text-xs text-[var(--dm-sage)] mt-1">{avatarNotice}</p>}
                {avatarError && <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">{avatarError}</p>}
              </div>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarSelected}
                className="hidden"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="w-4 h-4" />
                {uploadingAvatar ? 'Uploading...' : 'Upload Avatar'}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Full name</label>
              <Input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Preferred greeting name</label>
              <Input value={preferredName} maxLength={80} onChange={(e) => setPreferredName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Profile image URL (optional)</label>
              <Input value={photoUrl} maxLength={1000} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="https://..." />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Preferred language</label>
              <Select value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="English">English</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="Hindi">Hindi</option>
                <option value="German">German</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Time zone</label>
              <Select value={resolvedTz} onChange={(e) => setTimezone(e.target.value)}>
                {timezoneChoices.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--dm-border)] space-y-4">
            <h2 className="font-hand text-2xl font-bold text-[var(--dm-accent)]">Daily Anchor Times</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Wake-up time</label>
                <Input type="time" value={wakeUpTime} onChange={(e) => setWakeUpTime(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Bedtime</label>
                <Input type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Work / Study hours</label>
                <Input value={workSchedule} maxLength={120} onChange={(e) => setWorkSchedule(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Preferred meal times</label>
                <Input value={mealTimes} maxLength={160} onChange={(e) => setMealTimes(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {saved ? (
              <span className="text-xs font-medium text-[var(--dm-sage)]">Profile diary updated</span>
            ) : (
              <span />
            )}
            <Button type="submit">
              <Save className="w-4 h-4" />
              Save Profile
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

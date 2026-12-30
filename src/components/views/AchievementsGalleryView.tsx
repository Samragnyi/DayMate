import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  Droplets,
  Flame,
  History,
  Layers,
  LayoutGrid,
  Lock,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Timer,
  Trash2,
} from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { loadLocalPhoto } from '../../lib/localPhotoStore';
import { formatFileSize, formatTimestampReadable } from '../../lib/photoValidation';
import { getCategoryAccent } from '../../lib/utils';
import { ACTIVITY_CATEGORIES, type AchievementCategory, type PhotoProof } from '../../types/daymate';
import { QuickProofModal } from '../modals/QuickProofModal';
import { PastelButterfly, SparkleCluster, WashiTape } from '../stationery/StationeryDecor';
import { Button, Card, Input, Modal, Select, Textarea } from '../ui/Primitives';

const ACHIEVEMENT_ICONS: Record<AchievementCategory, React.FC<{ className?: string }>> = {
  routine: Sparkles,
  streak: Flame,
  wellness: Droplets,
  focus: Timer,
  photo: Camera,
};

const ProofImage: React.FC<{ proof: PhotoProof; className?: string }> = ({ proof, className = '' }) => {
  const [src, setSrc] = useState<string>(proof.imageUrl?.startsWith('http') ? proof.imageUrl : '');

  useEffect(() => {
    let active = true;
    if (proof.imageUrl?.startsWith('local://')) {
      loadLocalPhoto(proof.id).then((dataUrl) => {
        if (active && dataUrl) setSrc(dataUrl);
      });
    } else if (proof.imageUrl) {
      setSrc(proof.imageUrl);
    }
    return () => {
      active = false;
    };
  }, [proof.id, proof.imageUrl, proof.updatedAt]);

  if (!src) {
    return (
      <div className={`bg-[var(--dm-bg-subtle)] flex flex-col items-center justify-center text-xs text-[var(--dm-text-soft)] ${className}`}>
        <Camera className="w-6 h-6 mb-1" />
        <span>Loading photo</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={proof.activityTitle}
      referrerPolicy="no-referrer"
      className={`object-cover ${className}`}
    />
  );
};

export const AchievementsGalleryView: React.FC = () => {
  const {
    activities,
    achievements,
    completions,
    proofs,
    updatePhotoProofCaption,
    deletePhotoProof,
  } = useDayMate();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [groupMode, setGroupMode] = useState<'date' | 'category' | 'grid'>('date');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'with_photo' | 'without_photo'>('all');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [replaceTarget, setReplaceTarget] = useState<PhotoProof | null>(null);
  const [selectedProofId, setSelectedProofId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState('');
  const [editActivityId, setEditActivityId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const selectedProof = useMemo(
    () => (selectedProofId ? proofs.find((p) => p.id === selectedProofId) || null : null),
    [proofs, selectedProofId]
  );

  const months = useMemo(() => {
    const set = new Set<string>();
    proofs.forEach((p) => {
      if (p.date && p.date.length >= 7) set.add(p.date.slice(0, 7));
    });
    return Array.from(set).sort().reverse();
  }, [proofs]);

  const filteredProofs = useMemo(() => {
    return [...proofs]
      .filter((p) => (categoryFilter === 'All' ? true : p.category === categoryFilter))
      .filter((p) => (monthFilter === 'All' ? true : p.date.startsWith(monthFilter)))
      .filter((p) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          p.activityTitle.toLowerCase().includes(q) ||
          (p.caption || '').toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [proofs, categoryFilter, monthFilter, search]);

  const proofsByDate = useMemo(() => {
    const map = new Map<string, PhotoProof[]>();
    filteredProofs.forEach((p) => {
      const list = map.get(p.date) || [];
      list.push(p);
      map.set(p.date, list);
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredProofs]);

  const proofsByCategory = useMemo(() => {
    const map = new Map<string, PhotoProof[]>();
    filteredProofs.forEach((p) => {
      const list = map.get(p.category) || [];
      list.push(p);
      map.set(p.category, list);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredProofs]);

  const completionHistory = useMemo(() => {
    return completions
      .filter(
        (c) => c.status === 'completed_with_photo' || c.status === 'completed_without_photo'
      )
      .filter((c) => {
        if (historyFilter === 'with_photo') return c.status === 'completed_with_photo';
        if (historyFilter === 'without_photo') return c.status === 'completed_without_photo';
        return true;
      })
      .sort((a, b) => {
        const keyA = a.completedAt || a.updatedAt || a.date;
        const keyB = b.completedAt || b.updatedAt || b.date;
        return String(keyB).localeCompare(String(keyA));
      });
  }, [completions, historyFilter]);

  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const thisMonthCount = proofs.filter((p) => p.date.startsWith(currentMonthKey)).length;

  const openProofDetail = (proof: PhotoProof) => {
    setSelectedProofId(proof.id);
    setEditCaption(proof.caption || '');
    setEditActivityId(proof.activityId || '');
    setEditDate(proof.date);
    setShareNote(null);
  };

  const handleDownload = async (proof: PhotoProof) => {
    let url = proof.imageUrl || '';
    if (url.startsWith('local://')) {
      url = (await loadLocalPhoto(proof.id)) || '';
    }
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `daymate-${proof.date}-${proof.activityTitle.replace(/\s+/g, '-').toLowerCase()}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const washiTones: Array<'lavender' | 'blush' | 'sage' | 'cream'> = ['blush', 'lavender', 'sage', 'cream'];

  const renderProofCard = (proof: PhotoProof, idx: number) => {
    const tapeTone = washiTones[idx % washiTones.length];
    return (
      <Card key={proof.id} className="relative overflow-visible dm-cream-tint p-3.5 pb-4 flex flex-col dm-card-lift">
        <WashiTape tone={tapeTone} className="absolute -top-2 left-1/2 -translate-x-1/2 rotate-[-1.5deg] z-10" />
        <button
          type="button"
          onClick={() => openProofDetail(proof)}
          className="w-full h-48 rounded-2xl overflow-hidden cursor-pointer block border border-[var(--dm-border)] bg-[var(--dm-surface)]"
        >
          <ProofImage proof={proof} className="w-full h-full hover:scale-105 transition-transform duration-300" />
        </button>
        <div className="pt-3 px-1 space-y-2 flex-1 flex flex-col justify-between">
          <div>
            <p className="font-hand text-base text-[var(--dm-accent)] leading-none">
              {proof.date} · {proof.category}
            </p>
            <h3 className="font-display font-semibold text-sm mt-1">{proof.activityTitle}</h3>
            {proof.caption && <p className="text-xs text-[var(--dm-text-muted)] mt-1">{proof.caption}</p>}
            {Boolean(proof.createdAt) && formatTimestampReadable(proof.createdAt) && (
              <p className="text-[11px] font-mono text-[var(--dm-text-soft)] mt-1">
                Saved {formatTimestampReadable(proof.createdAt)}
              </p>
            )}
          </div>
          <div className="flex items-center justify-between gap-1 pt-2 border-t border-[var(--dm-border)]">
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--dm-text-soft)]">
              <Lock className="w-3 h-3" />
              {proof.sharedPublicly ? 'Shared' : 'Private'}
            </span>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                title="Replace photo"
                onClick={() => setReplaceTarget(proof)}
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleDownload(proof)} title="Download">
                <Download className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                title="Delete photo"
                onClick={() => {
                  if (window.confirm(`Delete photo for "${proof.activityTitle}"?`)) {
                    if (selectedProofId === proof.id) setSelectedProofId(null);
                    deletePhotoProof(proof);
                  }
                }}
              >
                <Trash2 className="w-4 h-4 text-red-500" />
              </Button>
            </div>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <p className="font-hand text-2xl text-[var(--dm-accent)] leading-none">Polaroid Scrapbook</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">My Achievements Gallery</h1>
            <p className="text-sm text-[var(--dm-text-muted)]">
              Your private pastel collection of daily completion photos and gentle milestones.
            </p>
          </div>
          <PastelButterfly className="hidden sm:block w-11 h-9 opacity-90" />
        </div>
        <Button onClick={() => setUploadOpen(true)}>
          <Camera className="w-4 h-4" />
          Upload Photo Proof
        </Button>
      </div>

      {/* Monthly Achievement Recap */}
      <Card className="relative overflow-hidden dm-lavender-tint flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <SparkleCluster className="hidden sm:block absolute right-4 top-2 w-12 h-12 opacity-70" />
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-[var(--dm-surface)] text-[var(--dm-accent)] flex items-center justify-center shrink-0 shadow-xs">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-[var(--dm-text-muted)]">Monthly Achievement Recap ({currentMonthKey})</p>
            <p className="font-display font-semibold text-base tabular-nums">
              {achievements.length} milestone badge{achievements.length === 1 ? '' : 's'} · {thisMonthCount} photo memor{thisMonthCount === 1 ? 'y' : 'ies'} this month · {proofs.length} total photos
            </p>
          </div>
        </div>
        <p className="text-xs text-[var(--dm-text-muted)] relative z-10">
          Private to your account by default · personal self-tracked records
        </p>
      </Card>

      {/* Earned Milestones */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold">Earned Milestones</h2>
            <p className="text-xs text-[var(--dm-text-muted)]">
              Automatically unlocked as you complete routine blocks, habit streaks, focus sprints, hydration goals, and photo memories.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[var(--dm-accent)] font-semibold">
            {achievements.length} unlocked
          </span>
        </div>

        {achievements.length === 0 ? (
          <p className="text-xs text-[var(--dm-text-muted)] py-3">
            Complete your first routine block, reach a hydration goal, or upload 3 photo memories to earn your first milestone badge.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {achievements.map((item) => {
              const Icon = ACHIEVEMENT_ICONS[item.category] || Award;
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)]/75 flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-2xl bg-[var(--dm-surface)] text-[var(--dm-accent)] flex items-center justify-center shrink-0 shadow-xs">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display font-semibold text-sm truncate">{item.title}</h3>
                    {item.description && (
                      <p className="text-xs text-[var(--dm-text-muted)] leading-relaxed">{item.description}</p>
                    )}
                    <p className="text-[11px] font-mono tabular-nums text-[var(--dm-text-soft)] pt-1">
                      {item.category} · Earned {item.earnedDate}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Filters & Organization Mode */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-[var(--dm-text-soft)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search captions, activities, memories..."
              className="pl-10"
            />
          </div>
          <div className="md:col-span-3">
            <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="All">All Categories</option>
              {ACTIVITY_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
              <option value="All">All Months</option>
              {months.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)]">
            <button
              type="button"
              onClick={() => setGroupMode('date')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                groupMode === 'date'
                  ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs'
                  : 'text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              By Date
            </button>
            <button
              type="button"
              onClick={() => setGroupMode('category')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                groupMode === 'category'
                  ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs'
                  : 'text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              By Category
            </button>
            <button
              type="button"
              onClick={() => setGroupMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                groupMode === 'grid'
                  ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs'
                  : 'text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              All Grid
            </button>
          </div>
          <span className="text-xs font-mono tabular-nums text-[var(--dm-text-muted)]">
            {filteredProofs.length} photo{filteredProofs.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Private Achievement Gallery */}
      {filteredProofs.length === 0 ? (
        <Card className="py-14 text-center space-y-3 dm-cream-tint">
          <Camera className="w-8 h-8 mx-auto text-[var(--dm-accent)]" />
          <p className="font-hand text-2xl font-bold text-[var(--dm-text)]">No scrapbook snapshots yet</p>
          <p className="text-sm text-[var(--dm-text-muted)] max-w-md mx-auto">
            Upload a photograph when completing a walk, study session, tea break, or creative project to pin it into your gallery.
          </p>
          <Button onClick={() => setUploadOpen(true)}>Add First Photo</Button>
        </Card>
      ) : groupMode === 'date' ? (
        <div className="space-y-6">
          {proofsByDate.map(([dateKey, items]) => (
            <section key={dateKey} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--dm-border)] pb-2">
                <h2 className="font-hand text-2xl font-bold flex items-center gap-2 text-[var(--dm-accent)]">
                  <Calendar className="w-4 h-4" />
                  <span>{dateKey}</span>
                </h2>
                <span className="text-xs font-mono tabular-nums text-[var(--dm-text-muted)]">
                  {items.length} photo{items.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-1">
                {items.map((p, idx) => renderProofCard(p, idx))}
              </div>
            </section>
          ))}
        </div>
      ) : groupMode === 'category' ? (
        <div className="space-y-6">
          {proofsByCategory.map(([catName, items]) => (
            <section key={catName} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--dm-border)] pb-2">
                <h2 className="font-display text-sm font-semibold flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: getCategoryAccent(catName) }}
                    aria-hidden="true"
                  />
                  <span>{catName}</span>
                </h2>
                <span className="text-xs font-mono tabular-nums text-[var(--dm-text-muted)]">
                  {items.length} photo{items.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-1">
                {items.map((p, idx) => renderProofCard(p, idx))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-1">
          {filteredProofs.map((p, idx) => renderProofCard(p, idx))}
        </div>
      )}

      {/* Personal Achievement History */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <History className="w-4 h-4 text-[var(--dm-accent)]" />
              Personal Achievement History
            </h2>
            <p className="text-xs text-[var(--dm-text-muted)]">
              Chronological log of your completed routine activities with timestamps and linked completion photos.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)] self-start">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'with_photo', label: 'With Photo' },
                { id: 'without_photo', label: 'No Photo' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setHistoryFilter(opt.id)}
                className={`px-2.5 py-1 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                  historyFilter === opt.id
                    ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs'
                    : 'text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {completionHistory.length === 0 ? (
          <p className="text-xs text-[var(--dm-text-muted)] py-3">
            No completed activity records match this filter yet.
          </p>
        ) : (
          <div className="divide-y divide-[var(--dm-border)]">
            {completionHistory.slice(0, 20).map((entry) => {
              const act = activities.find((a) => a.id === entry.activityId);
              const linkedProof = entry.photoProofId
                ? proofs.find((p) => p.id === entry.photoProofId)
                : undefined;
              const stamp = formatTimestampReadable(entry.completedAt || entry.updatedAt);

              return (
                <div
                  key={entry.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-[var(--dm-sage)] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {act?.title || linkedProof?.activityTitle || 'Routine activity'}
                      </p>
                      <p className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums">
                        {entry.date}
                        {stamp ? ` · Completed ${stamp}` : ''}
                        {act?.category ? ` · ${act.category}` : ''} ·{' '}
                        {entry.status === 'completed_with_photo'
                          ? 'Completed with photo'
                          : 'Completed'}
                      </p>
                      {entry.note && (
                        <p className="text-xs text-[var(--dm-text-muted)] mt-0.5">{entry.note}</p>
                      )}
                    </div>
                  </div>
                  {linkedProof && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openProofDetail(linkedProof)}
                      className="self-start sm:self-center shrink-0"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      View Photo
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <QuickProofModal open={uploadOpen} onClose={() => setUploadOpen(false)} />

      <QuickProofModal
        open={!!replaceTarget}
        onClose={() => setReplaceTarget(null)}
        replaceTarget={replaceTarget}
      />

      <Modal
        open={!!selectedProof}
        onClose={() => setSelectedProofId(null)}
        title={selectedProof?.activityTitle || 'Achievement Photo'}
        maxWidthClass="max-w-xl"
      >
        {selectedProof && (
          <div className="space-y-4">
            <ProofImage proof={selectedProof} className="w-full max-h-80 rounded-2xl" />

            <div className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums space-y-1">
              <p>
                {selectedProof.date} · {selectedProof.category}
                {selectedProof.sizeBytes ? ` · ${formatFileSize(selectedProof.sizeBytes)}` : ''}
              </p>
              <p>
                {selectedProof.createdAt ? `Saved ${formatTimestampReadable(selectedProof.createdAt)} · ` : ''}
                {selectedProof.sharedPublicly ? 'Voluntary sharing enabled' : 'Private personal photo'}
              </p>
            </div>

            {activities.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Attached routine activity</label>
                  <Select value={editActivityId} onChange={(e) => setEditActivityId(e.target.value)}>
                    <option value="">Keep current ({selectedProof.activityTitle})</option>
                    {activities.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title} ({a.category})
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Completion date</label>
                  <Input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium mb-1">Caption</label>
              <Textarea
                rows={2}
                maxLength={400}
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
              />
            </div>

            {shareNote && <p className="text-xs text-[var(--dm-sage)]">{shareNote}</p>}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setReplaceTarget(selectedProof)}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Replace Photo
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await updatePhotoProofCaption(selectedProof.id, editCaption, true);
                    if (navigator.share) {
                      navigator
                        .share({
                          title: `DayMate Achievement: ${selectedProof.activityTitle}`,
                          text:
                            editCaption ||
                            `Completed ${selectedProof.activityTitle} on ${selectedProof.date}!`,
                        })
                        .catch(() => {});
                    } else {
                      await navigator.clipboard?.writeText(
                        `Completed "${selectedProof.activityTitle}" on ${selectedProof.date} with DayMate!`
                      );
                      setShareNote('Achievement summary copied to clipboard.');
                    }
                  }}
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </Button>
                {selectedProof.sharedPublicly && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await updatePhotoProofCaption(selectedProof.id, editCaption, false);
                      setShareNote('Marked strictly private.');
                    }}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Keep Private
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => handleDownload(selectedProof)}>
                  <Download className="w-4 h-4" />
                  Download
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  title="Delete photo"
                  onClick={async () => {
                    if (window.confirm(`Delete photo for "${selectedProof.activityTitle}"?`)) {
                      const target = selectedProof;
                      setSelectedProofId(null);
                      await deletePhotoProof(target);
                    }
                  }}
                >
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              </div>
              <Button
                size="sm"
                disabled={savingMeta}
                onClick={async () => {
                  setSavingMeta(true);
                  try {
                    const matchedAct = activities.find((a) => a.id === editActivityId);
                    await updatePhotoProofCaption(
                      selectedProof.id,
                      editCaption,
                      selectedProof.sharedPublicly,
                      {
                        activityId: matchedAct ? matchedAct.id : selectedProof.activityId,
                        activityTitle: matchedAct
                          ? matchedAct.title
                          : selectedProof.activityTitle,
                        category: matchedAct ? matchedAct.category : selectedProof.category,
                        date: editDate || selectedProof.date,
                      }
                    );
                    setSelectedProofId(null);
                  } finally {
                    setSavingMeta(false);
                  }
                }}
              >
                {savingMeta ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

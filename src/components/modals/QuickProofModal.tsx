import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, ImagePlus, Upload, Video, X } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { formatFileSize, validateImageFile } from '../../lib/photoValidation';
import { ACTIVITY_CATEGORIES, type PhotoProof, type RoutineActivity } from '../../types/daymate';
import { formatTime12, getTodayKey } from '../../lib/utils';
import { Button, Input, Modal, Select, Textarea } from '../ui/Primitives';

interface QuickProofModalProps {
  open: boolean;
  onClose: () => void;
  activity?: RoutineActivity | null;
  defaultDate?: string;
  replaceTarget?: PhotoProof | null;
}

export const QuickProofModal: React.FC<QuickProofModalProps> = ({
  open,
  onClose,
  activity,
  defaultDate,
  replaceTarget,
}) => {
  const { activities, uploadPhotoProof, replacePhotoProof, setActivityCompletion } = useDayMate();
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [selectedActivityId, setSelectedActivityId] = useState(activity?.id || '');
  const [activityTitle, setActivityTitle] = useState(activity?.title || '');
  const [category, setCategory] = useState(activity?.category || 'Morning walk');
  const [date, setDate] = useState(defaultDate || getTodayKey());
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    if (open) {
      if (replaceTarget) {
        setSelectedActivityId(replaceTarget.activityId || '');
        setActivityTitle(replaceTarget.activityTitle);
        setCategory(replaceTarget.category);
        setDate(replaceTarget.date);
        setCaption(replaceTarget.caption || '');
      } else {
        setSelectedActivityId(activity?.id || '');
        setActivityTitle(activity?.title || '');
        setCategory(activity?.category || 'Morning walk');
        setDate(defaultDate || getTodayKey());
        setCaption('');
      }
      setFile(null);
      setPreviewUrl(null);
      setError(null);
      setWarning(null);
    } else {
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
  }, [open, activity, defaultDate, replaceTarget]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectActivity = (actId: string) => {
    setSelectedActivityId(actId);
    const found = activities.find((a) => a.id === actId);
    if (found) {
      setActivityTitle(found.title);
      setCategory(found.category);
    }
  };

  const handleFilePick = (picked: File | undefined) => {
    if (!picked) return;
    const check = validateImageFile(picked, 'proof');
    if (!check.valid) {
      setError(check.error || 'Invalid image file.');
      return;
    }
    setError(null);
    setFile(picked);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(picked));
  };

  const startLiveCamera = async () => {
    setError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }
      }, 50);
    } catch {
      // Fall back to native camera file picker if live camera access is unavailable or blocked
      cameraInputRef.current?.click();
    }
  };

  const snapFromLiveCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError('Camera is still warming up. Please try again in a moment.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Could not capture frame from camera.');
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError('Could not save captured photo.');
          return;
        }
        const capturedFile = new File([blob], `daymate_capture_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        stopCameraStream();
        handleFilePick(capturedFile);
      },
      'image/jpeg',
      0.9
    );
  };

  const linkedActivity =
    activity || activities.find((a) => a.id === selectedActivityId) || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return setError('Please take or select a photo first.');
    if (!activityTitle.trim()) return setError('Please enter or select an activity.');

    setUploading(true);
    setError(null);
    try {
      if (replaceTarget) {
        const res = await replacePhotoProof(replaceTarget, file, caption.trim());
        if (res.storageWarning) {
          setWarning(res.storageWarning);
          setTimeout(() => onClose(), 1800);
        } else {
          onClose();
        }
      } else {
        const result = await uploadPhotoProof(file, {
          activityId: linkedActivity?.id,
          activityTitle: activityTitle.trim(),
          category,
          caption: caption.trim(),
          date,
        });
        if (linkedActivity) {
          await setActivityCompletion(linkedActivity, date, 'completed_with_photo', {
            photoProofId: result.proofId,
            note: caption.trim(),
          });
        }
        if (result.storageWarning) {
          setWarning(result.storageWarning);
          setTimeout(() => onClose(), 1800);
        } else {
          onClose();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        stopCameraStream();
        onClose();
      }}
      title={replaceTarget ? `Replace Photo · ${replaceTarget.activityTitle}` : 'Save Personal Completion Photo'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-[var(--dm-text-muted)] leading-relaxed">
          Stored privately for your personal routine record — never shared publicly unless you choose, and intended for personal self-tracking rather than independent verification.
        </p>

        {linkedActivity?.requirePhotoProof && !replaceTarget && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--dm-accent-soft)]/50 text-xs text-[var(--dm-accent)] font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Photo proof is enabled for &ldquo;{linkedActivity.title}&rdquo;.</span>
          </div>
        )}

        {!replaceTarget && !activity && activities.length > 0 && (
          <div>
            <label className="block text-xs font-medium mb-1">Attach to routine activity (optional)</label>
            <Select value={selectedActivityId} onChange={(e) => handleSelectActivity(e.target.value)}>
              <option value="">Custom / standalone completion memory</option>
              {activities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} ({formatTime12(a.startTime)} · {a.category})
                </option>
              ))}
            </Select>
          </div>
        )}

        {!replaceTarget && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Activity name</label>
                <Input
                  value={activityTitle}
                  maxLength={140}
                  onChange={(e) => setActivityTitle(e.target.value)}
                  placeholder="e.g., Morning walk in the park"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {ACTIVITY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </Select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Completion date</label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
          </>
        )}

        <div className="rounded-2xl border border-dashed border-[var(--dm-border-strong)] bg-[var(--dm-bg-subtle)] p-4 text-center space-y-3">
          {cameraOpen ? (
            <div className="space-y-3">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-60 rounded-xl bg-black object-cover"
              />
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button type="button" size="sm" onClick={snapFromLiveCamera}>
                  <Camera className="w-4 h-4" />
                  Snap Photo
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={stopCameraStream}>
                  <X className="w-4 h-4" />
                  Cancel Camera
                </Button>
              </div>
            </div>
          ) : previewUrl ? (
            <div className="space-y-2">
              <img
                src={previewUrl}
                alt="Selected completion preview"
                className="max-h-56 mx-auto rounded-xl object-cover"
              />
              {file && (
                <p className="text-[11px] font-mono text-[var(--dm-text-muted)]">
                  {file.name} · {formatFileSize(file.size)}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-xs text-[var(--dm-text-muted)]">
                Take a picture with your camera or choose an existing photo from your gallery.
              </p>
              <p className="text-[11px] text-[var(--dm-text-soft)]">
                Allowed: JPEG, PNG, WebP, HEIC · Up to 10 MB original (compressed under 5 MB)
              </p>
            </div>
          )}

          {!cameraOpen && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  handleFilePick(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                className="hidden"
                onChange={(e) => {
                  handleFilePick(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <Button type="button" variant="secondary" size="sm" onClick={startLiveCamera}>
                <Video className="w-4 h-4" />
                Live Camera
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => cameraInputRef.current?.click()}>
                <Camera className="w-4 h-4" />
                Device Camera
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => galleryInputRef.current?.click()}>
                <ImagePlus className="w-4 h-4" />
                Choose from Gallery
              </Button>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Caption or reflection (optional)</label>
          <Textarea
            rows={2}
            maxLength={400}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="How did this activity feel today?"
          />
        </div>

        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        {warning && <p className="text-xs text-amber-600 dark:text-amber-400">{warning}</p>}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              stopCameraStream();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={uploading}>
            <Upload className="w-4 h-4" />
            {uploading ? 'Saving...' : replaceTarget ? 'Save Replacement Photo' : 'Save Photo Proof'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

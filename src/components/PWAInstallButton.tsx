import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Button, Modal } from './ui/Primitives';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <Button variant="secondary" size="sm" onClick={install} title="Install DayMate App">
        <Download className="w-4 h-4" />
        {!compact && <span>Install App</span>}
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button variant="outline" size="sm" onClick={() => setShowIOSGuide(true)} title="Install on iOS">
          <Download className="w-4 h-4" />
          {!compact && <span>Install App</span>}
        </Button>
        <Modal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} title="Install DayMate on iPhone or iPad" maxWidthClass="max-w-sm">
          <div className="space-y-3 text-sm text-[var(--dm-text-muted)]">
            <p>1. Tap the <strong>Share</strong> icon in the Safari toolbar.</p>
            <p>2. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
            <p>3. Confirm by tapping <strong>Add</strong> for a full-screen DayMate experience.</p>
            <Button className="w-full mt-2" onClick={() => setShowIOSGuide(false)}>Done</Button>
          </div>
        </Modal>
      </>
    );
  }

  return null;
};

import React from 'react';
import { Button, Card } from './ui/Primitives';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('DayMate ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something interrupted your session. You can reload safely without losing saved records.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error && parsed.operationType) {
          friendly = `Database access check (${parsed.operationType}): ${parsed.error}`;
        }
      } catch {
        // Keep friendly fallback
      }
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--dm-bg)]">
          <Card className="max-w-md w-full space-y-4">
            <h2 className="font-display text-xl font-bold text-[var(--dm-text)]">DayMate paused to protect your data</h2>
            <p className="text-sm text-[var(--dm-text-muted)]">{friendly}</p>
            <div className="flex gap-3">
              <Button onClick={() => window.location.reload()}>Reload DayMate</Button>
            </div>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}

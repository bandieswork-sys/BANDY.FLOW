import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const raw = error instanceof Error ? error.message : String(error);
    let friendly = 'Something unexpected happened while syncing your workspace.';
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed?.error) {
        if (parsed.error.includes('Quota exceeded')) {
          friendly =
            'Daily cloud database quota reached. Your local changes are safe and cloud sync will resume tomorrow.';
        } else if (parsed.error.includes('permission') || parsed.error.includes('PERMISSION_DENIED')) {
          friendly = 'Cloud sync permission check failed. Please sign in again with a verified Google account.';
        } else {
          friendly = parsed.error;
        }
      }
    } catch {
      if (raw) friendly = raw;
    }
    return { hasError: true, message: friendly };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center p-6 bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7] font-sf-pro">
          <div className="max-w-md w-full rounded-3xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] p-6 shadow-xl flex flex-col gap-4 text-center">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em]">
              Workspace recovery
            </h2>
            <p className="text-[13.5px] text-[#6E6E73] dark:text-[#AEAEB2] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mx-auto px-5 py-2 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white font-sf-compact text-[13px] font-semibold hover:opacity-90 transition-opacity"
            >
              Reload Atelier
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

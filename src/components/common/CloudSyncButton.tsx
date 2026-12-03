import React, { useEffect, useRef, useState } from 'react';
import { useWorkspace } from '../../store/workspaceStore';

interface CloudSyncButtonProps {
  compact?: boolean;
}

export const CloudSyncButton: React.FC<CloudSyncButtonProps> = ({ compact = false }) => {
  const { cloudUser, authReady, isCloudSyncing, signInWithGoogle, signOutCloud, isReadOnly } =
    useWorkspace();
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  if (isReadOnly || !authReady) return null;

  if (!cloudUser) {
    return (
      <button
        type="button"
        onClick={() => void signInWithGoogle()}
        title="Sign in with Google to sync your spaces across all devices"
        className={`flex items-center gap-1.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white font-sf-compact font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 shadow-xs ${
          compact ? 'px-2.5 py-1.5 text-[12px]' : 'px-3 py-1.5 text-[12.5px]'
        }`}
      >
        <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
          <path
            d="M7.5 18.5H17C19.2 18.5 21 16.8 21 14.6C21 12.6 19.5 11 17.6 10.7C17 7.4 14.1 5 10.7 5C7.1 5 4.2 7.7 3.9 11.2C2.8 11.9 2 13.1 2 14.6C2 16.8 3.8 18.5 6 18.5H7.5Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className={compact ? 'hidden xl:inline' : 'hidden sm:inline'}>Sign in to sync</span>
        <span className={compact ? 'xl:hidden' : 'sm:hidden'}>Sync</span>
      </button>
    );
  }

  const initials = (cloudUser.displayName || cloudUser.email || 'A')
    .trim()
    .slice(0, 1)
    .toUpperCase();

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        title={`Synced as ${cloudUser.email || cloudUser.displayName || 'Google Account'}`}
        className={`flex items-center gap-1.5 rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-white/90 dark:bg-[#1C1C1E]/90 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-[#2C2C2E] transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'pl-1 pr-2 py-1 text-[12px]' : 'pl-1 pr-2.5 py-1 text-[12px]'
        }`}
      >
        {cloudUser.photoURL ? (
          <img
            src={cloudUser.photoURL}
            alt={cloudUser.displayName || 'Account'}
            referrerPolicy="no-referrer"
            className="w-5 h-5 rounded-full object-cover shrink-0"
          />
        ) : (
          <span className="w-5 h-5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white font-sf-rounded text-[10.5px] font-bold flex items-center justify-center shrink-0">
            {initials}
          </span>
        )}
        <span className={`font-sf-compact font-medium ${compact ? 'hidden xl:inline' : 'hidden sm:inline'}`}>
          {isCloudSyncing ? 'Syncing…' : 'Synced'}
        </span>
      </button>

      {menuOpen && (
        <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-2xl border border-black/[0.08] dark:border-white/[0.12] shadow-[0_16px_40px_rgba(0,0,0,0.16)] p-3.5 z-50 flex flex-col gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {cloudUser.photoURL ? (
              <img
                src={cloudUser.photoURL}
                alt={cloudUser.displayName || 'Account'}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover shrink-0"
              />
            ) : (
              <span className="w-9 h-9 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white font-sf-rounded text-[14px] font-bold flex items-center justify-center shrink-0">
                {initials}
              </span>
            )}
            <div className="min-w-0">
              <p className="font-sf-pro text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                {cloudUser.displayName || 'Atelier Account'}
              </p>
              <p className="font-sf-compact text-[11.5px] text-[#6E6E73] dark:text-[#98989D] truncate">
                {cloudUser.email}
              </p>
            </div>
          </div>

          <p className="font-sf-compact text-[11.5px] text-[#6E6E73] dark:text-[#98989D] leading-snug border-t border-black/[0.06] dark:border-white/[0.08] pt-2.5">
            {isCloudSyncing
              ? 'Updating your spaces across devices…'
              : 'All spaces, cards, tags, and media sync automatically across every device signed in with this account.'}
          </p>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              void signOutCloud();
            }}
            className="w-full py-1.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] hover:bg-[#FF3B30]/12 hover:text-[#FF3B30] font-sf-compact text-[12.5px] font-medium transition-colors"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
};

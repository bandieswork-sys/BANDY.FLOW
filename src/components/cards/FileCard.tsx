import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createId, useWorkspace } from '../../store/workspaceStore';
import { CardItem } from '../../types/workspace';
import { resolveMediaUrl, saveMediaBlob } from '../../utils/storage';
import { SFDoc, SFDownload, SFMusic, SFPause, SFPlay, SFUpload } from '../icons/AppleIcons';

interface FileCardProps {
  card: CardItem;
}

function formatBytes(bytes?: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const FileCard: React.FC<FileCardProps> = ({ card }) => {
  const { updateCard, isReadOnly, showToast } = useWorkspace();
  const [resolvedUrl, setResolvedUrl] = useState<string | undefined>(undefined);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    resolveMediaUrl(card.fileSrc).then((u) => {
      if (active) setResolvedUrl(u);
    });
    return () => {
      active = false;
    };
  }, [card.fileSrc]);

  const bars = useMemo(() => {
    const seed = card.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return Array.from({ length: 18 }, (_, i) => {
      const h = 28 + ((Math.sin(seed + i * 1.4) + 1) * 0.5) * 68;
      return Math.round(h);
    });
  }, [card.id]);

  const handleFileUpload = async (file: File) => {
    const mediaId = createId('file');
    await saveMediaBlob(mediaId, file);
    const isAudio =
      file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac)$/i.test(file.name);
    updateCard(
      card.id,
      {
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'application/octet-stream',
        fileSrc: `idb://${mediaId}`,
        isAudio,
      },
      true
    );
    showToast(`Attached ${file.name}`);
  };

  const toggleAudio = () => {
    const el = audioRef.current;
    if (!el || !resolvedUrl) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  if (!card.fileSrc && !card.fileName) {
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full h-full flex flex-col items-center justify-center p-3.5 gap-2 text-center font-sf-pro"
      >
        <p className="font-sf-compact text-[12px] text-[#6E6E73] dark:text-[#98989D]">
          Attach PDF, Audio, or File
        </p>
        {!isReadOnly && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-1.5 rounded-full font-sf-rounded text-[11.5px] font-semibold bg-[#007AFF] dark:bg-[#0A84FF] text-white flex items-center gap-1.5 hover:opacity-90 transition-opacity"
          >
            <SFUpload className="w-3.5 h-3.5" />
            Choose File
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFileUpload(f);
          }}
        />
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col justify-between p-[18px] overflow-hidden font-sf-pro">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] flex items-center justify-center shrink-0 text-[#3A3A3C] dark:text-[#E5E5EA]">
            {card.isAudio ? (
              <SFMusic className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
            ) : (
              <SFDoc className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-sf-pro text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {card.fileName || 'Attachment'}
            </p>
            <p className="font-sf-mono text-[11px] tabular-nums text-[#6E6E73] dark:text-[#98989D] mt-0.5 truncate">
              {formatBytes(card.fileSize)} · {(card.mimeType?.split('/')[1] || 'file').toUpperCase()}
            </p>
          </div>
        </div>

        <div onPointerDown={(e) => e.stopPropagation()} className="flex items-center gap-1 shrink-0">
          {resolvedUrl && (
            <a
              href={resolvedUrl}
              download={card.fileName || 'attachment'}
              title="Download file"
              className="p-1.5 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D] transition-colors"
            >
              <SFDownload className="w-3.5 h-3.5" />
            </a>
          )}
          {!isReadOnly && (
            <button
              type="button"
              title="Replace file"
              onClick={() => fileInputRef.current?.click()}
              className="p-1.5 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D] transition-colors"
            >
              <SFUpload className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {card.isAudio && resolvedUrl && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="mt-3 pt-3 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center gap-2.5 min-w-0"
        >
          <button
            type="button"
            onClick={toggleAudio}
            className="w-7 h-7 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity"
          >
            {playing ? <SFPause className="w-3.5 h-3.5" /> : <SFPlay className="w-3.5 h-3.5 ml-0.5" />}
          </button>

          {/* Waveform scrub bar */}
          <div
            onClick={(e) => {
              const el = audioRef.current;
              if (!el || !duration) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              el.currentTime = ratio * duration;
              setProgress(el.currentTime);
            }}
            className="flex-1 min-w-0 h-7 flex items-center gap-[2px] cursor-pointer"
          >
            {bars.map((heightPct, i) => {
              const ratio = duration > 0 ? progress / duration : 0;
              const active = i / bars.length <= ratio;
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-full transition-colors ${
                    active ? 'bg-[#007AFF] dark:bg-[#0A84FF]' : 'bg-[#D1D1D6] dark:bg-[#3A3A3C]'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              );
            })}
          </div>

          <span className="font-sf-mono text-[10.5px] tabular-nums text-[#6E6E73] dark:text-[#98989D] shrink-0 whitespace-nowrap">
            {formatTime(progress)} / {formatTime(duration)}
          </span>

          <audio
            ref={audioRef}
            src={resolvedUrl}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
            onEnded={() => {
              setPlaying(false);
              setProgress(0);
            }}
          />
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFileUpload(f);
        }}
      />
    </div>
  );
};

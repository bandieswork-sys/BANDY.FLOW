import React, { useEffect, useRef, useState } from 'react';
import { createId, useWorkspace } from '../../store/workspaceStore';
import { CardItem } from '../../types/workspace';
import { resolveMediaUrl, saveMediaBlob } from '../../utils/storage';
import { resolveCardSurface } from '../../utils/color';
import { SmartInput } from '../common/SmartInputs';
import { SFLink, SFLock, SFMaximize, SFPhoto, SFUnlock, SFUpload } from '../icons/AppleIcons';

interface ImageCardProps {
  card: CardItem;
  isSelected: boolean;
}

export const ImageCard: React.FC<ImageCardProps> = ({ card, isSelected }) => {
  const { workspace, updateCard, setLightboxCardId, isReadOnly, showToast } = useWorkspace();
  const isDark = workspace.theme === 'dark';
  const [resolvedUrl, setResolvedUrl] = useState<string | undefined>(undefined);
  const [loadError, setLoadError] = useState(false);
  const [urlInputMode, setUrlInputMode] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    setLoadError(false);
    resolveMediaUrl(card.imageSrc).then((url) => {
      if (active) setResolvedUrl(url);
    });
    return () => {
      active = false;
    };
  }, [card.imageSrc]);

  const handleFilePick = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file');
      return;
    }
    const mediaId = createId('media');
    await saveMediaBlob(mediaId, file);
    updateCard(card.id, { imageSrc: `idb://${mediaId}`, mediaId }, true);
    showToast('Image stored in workspace');
  };

  const applyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    updateCard(card.id, { imageSrc: trimmed }, true);
    setUrlInputMode(false);
    setUrlDraft('');
  };

  const fitMode = card.imageFit ?? 'cover';
  const hasCustomSurface = Boolean(resolveCardSurface(card.cardColor, isDark));

  return (
    <div
      className={`w-full h-full flex flex-col rounded-[20px] overflow-hidden font-sf-pro ${
        hasCustomSurface ? '' : 'bg-white dark:bg-[#1C1C1E]'
      }`}
      onDoubleClick={(e) => {
        if (resolvedUrl && !loadError) {
          e.stopPropagation();
          setLightboxCardId(card.id);
        }
      }}
    >
      {/* Image Viewport */}
      <div className="relative flex-1 min-h-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] overflow-hidden group">
        {resolvedUrl && !loadError ? (
          <img
            src={resolvedUrl}
            alt={card.caption || 'Moodboard visual reference'}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setLoadError(true)}
            className={`w-full h-full select-none pointer-events-none ${
              fitMode === 'contain' ? 'object-contain p-2' : 'object-cover'
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center gap-2.5 bg-[#F2F2F7] dark:bg-[#2C2C2E]">
            <SFPhoto className="w-7 h-7 text-[#8E8E93]" />
            <p className="font-sf-compact text-[12px] text-[#6E6E73] dark:text-[#98989D]">
              {loadError ? 'Unable to load image URL' : 'Drop an image or choose source'}
            </p>
            {!isReadOnly && !urlInputMode && (
              <div onPointerDown={(e) => e.stopPropagation()} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-full font-sf-rounded text-[11.5px] font-semibold bg-[#007AFF] dark:bg-[#0A84FF] text-white hover:opacity-90 flex items-center gap-1 shadow-xs"
                >
                  <SFUpload className="w-3 h-3" />
                  Upload
                </button>
                <button
                  type="button"
                  onClick={() => setUrlInputMode(true)}
                  className="px-3 py-1.5 rounded-full font-sf-compact text-[11.5px] font-medium bg-white dark:bg-[#3A3A3C] border border-black/[0.08] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.1] flex items-center gap-1"
                >
                  <SFLink className="w-3 h-3" />
                  Paste URL
                </button>
              </div>
            )}
            {urlInputMode && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5 w-full max-w-[220px]"
              >
                <input
                  type="url"
                  dir="auto"
                  value={urlDraft}
                  placeholder="https://…"
                  onChange={(e) => setUrlDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && applyUrl()}
                  className="flex-1 min-w-0 px-2.5 py-1 font-sf-mono text-[11.5px] rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
                />
                <button
                  type="button"
                  onClick={applyUrl}
                  className="px-2.5 py-1 rounded-full font-sf-rounded text-[11px] font-semibold bg-[#007AFF] dark:bg-[#0A84FF] text-white"
                >
                  Set
                </button>
              </div>
            )}
          </div>
        )}

        {/* Quick Image Controls Overlay */}
        {resolvedUrl && !loadError && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`absolute top-2.5 right-2.5 flex items-center gap-1 transition-opacity ${
              isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            {!isReadOnly && (
              <>
                <button
                  type="button"
                  title={fitMode === 'cover' ? 'Switch to Contain' : 'Switch to Cover'}
                  onClick={() =>
                    updateCard(card.id, { imageFit: fitMode === 'cover' ? 'contain' : 'cover' }, true)
                  }
                  className="px-2.5 py-1 rounded-full font-sf-compact text-[10.5px] font-medium bg-black/55 text-white backdrop-blur-xl hover:bg-black/75 transition-colors"
                >
                  {fitMode === 'cover' ? 'Cover' : 'Contain'}
                </button>
                <button
                  type="button"
                  title={card.aspectLocked ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                  onClick={() => updateCard(card.id, { aspectLocked: !card.aspectLocked }, true)}
                  className="p-1.5 rounded-full bg-black/55 text-white backdrop-blur-xl hover:bg-black/75 transition-colors"
                >
                  {card.aspectLocked ? <SFLock className="w-3 h-3" /> : <SFUnlock className="w-3 h-3" />}
                </button>
              </>
            )}
            <button
              type="button"
              title="Open Lightbox"
              onClick={() => setLightboxCardId(card.id)}
              className="p-1.5 rounded-full bg-black/55 text-white backdrop-blur-xl hover:bg-black/75 transition-colors"
            >
              <SFMaximize className="w-3 h-3" />
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFilePick(file);
          }}
        />
      </div>

      {/* Caption Footer */}
      <div className={`px-4 py-2.5 shrink-0 ${hasCustomSurface ? '' : 'bg-white dark:bg-[#1C1C1E]'}`}>
        <SmartInput
          type="text"
          dir="auto"
          value={card.caption ?? ''}
          readOnly={isReadOnly}
          placeholder="Add caption…"
          onPointerDown={(e) => {
            if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
          }}
          onChange={(e) => updateCard(card.id, { caption: e.target.value }, false)}
          onBlur={(e) => updateCard(card.id, { caption: e.target.value }, true)}
          className="w-full bg-transparent font-sf-compact text-[12.5px] text-[#6E6E73] dark:text-[#98989D] placeholder:text-[#8E8E93] focus:outline-none truncate"
        />
      </div>
    </div>
  );
};

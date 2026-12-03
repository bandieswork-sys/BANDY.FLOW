import React, { useEffect, useState } from 'react';
import { SFDownload, SFX } from '../icons/AppleIcons';
import { useWorkspace } from '../../store/workspaceStore';
import { resolveMediaUrl } from '../../utils/storage';

export const LightboxModal: React.FC = () => {
  const { workspace, lightboxCardId, setLightboxCardId } = useWorkspace();
  const [url, setUrl] = useState<string | undefined>(undefined);

  const card = lightboxCardId ? workspace.cards[lightboxCardId] : undefined;

  useEffect(() => {
    let active = true;
    if (!card?.imageSrc) {
      setUrl(undefined);
      return;
    }
    resolveMediaUrl(card.imageSrc).then((u) => {
      if (active) setUrl(u);
    });
    return () => {
      active = false;
    };
  }, [card?.imageSrc]);

  useEffect(() => {
    if (!lightboxCardId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxCardId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxCardId, setLightboxCardId]);

  if (!lightboxCardId || !card) return null;

  return (
    <div
      onClick={() => setLightboxCardId(null)}
      className="no-print fixed inset-0 z-50 bg-black/80 backdrop-blur-2xl flex flex-col items-center justify-center p-6"
    >
      <div className="absolute top-4 right-4 flex items-center gap-2">
        {url && (
          <a
            href={url}
            download={`${card.caption || 'image'}.jpg`}
            onClick={(e) => e.stopPropagation()}
            className="p-2.5 rounded-full bg-white/15 backdrop-blur-xl text-white hover:bg-white/25 transition-colors"
            title="Download image"
          >
            <SFDownload className="w-5 h-5" />
          </a>
        )}
        <button
          type="button"
          onClick={() => setLightboxCardId(null)}
          className="p-2.5 rounded-full bg-white/15 backdrop-blur-xl text-white hover:bg-white/25 transition-colors"
          title="Close preview (Esc)"
        >
          <SFX className="w-5 h-5" />
        </button>
      </div>

      {url && (
        <img
          src={url}
          alt={card.caption || 'Full preview'}
          referrerPolicy="no-referrer"
          onClick={(e) => e.stopPropagation()}
          className="max-w-[90vw] max-h-[82vh] object-contain rounded-2xl shadow-2xl"
        />
      )}

      {card.caption && (
        <p dir="auto" className="font-sf-pro mt-4 text-[13.5px] text-white/85 text-center max-w-xl">
          {card.caption}
        </p>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { CardItem } from '../../types/workspace';
import { normalizeUrl, parseSmartUrl } from '../../utils/embeds';
import { resolveCardSurface } from '../../utils/color';
import { SmartInput, SmartTextarea } from '../common/SmartInputs';
import {
  SFClick,
  SFExternalLink,
  SFGlobe,
  SFHandRaised,
  SFLink,
  SFPencil,
} from '../icons/AppleIcons';

interface LinkCardProps {
  card: CardItem;
}

export const LinkCard: React.FC<LinkCardProps> = ({ card }) => {
  const { workspace, updateCard, isReadOnly } = useWorkspace();
  const isDark = workspace.theme === 'dark';
  const [editingUrl, setEditingUrl] = useState(!card.url);
  const [urlDraft, setUrlDraft] = useState(card.url ?? '');
  const [interactMode, setInteractMode] = useState(false);

  const applyUrl = () => {
    const normalized = normalizeUrl(urlDraft);
    if (!normalized) return;
    const parsed = parseSmartUrl(normalized);
    updateCard(
      card.id,
      {
        url: normalized,
        embedProvider: parsed.provider,
        embedUrl: parsed.embedUrl ?? undefined,
        title: card.title && card.title !== 'Web Link or Embed' ? card.title : parsed.titleSuggestion,
        description: card.description || parsed.descriptionSuggestion,
        favicon: parsed.favicon,
      },
      true
    );
    setEditingUrl(false);
  };

  const hasEmbed = Boolean(card.embedUrl && card.embedProvider && card.embedProvider !== 'none');
  const domainLabel = (() => {
    try {
      return new URL(card.url || '').hostname.replace(/^www\./, '');
    } catch {
      return card.url || 'web link';
    }
  })();

  if (editingUrl && !isReadOnly) {
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full h-full flex flex-col justify-center p-4 gap-2.5 font-sf-pro"
      >
        <div className="flex items-center gap-2 font-sf-compact text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
          <SFLink className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
          <span>Paste URL or Embed (YouTube, Vimeo, Spotify, Figma, Loom)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="url"
            dir="auto"
            autoFocus
            value={urlDraft}
            placeholder="https://youtube.com/watch?v=…"
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyUrl()}
            className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F2F2F7] dark:bg-[#2C2C2E] font-sf-mono text-[12px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
          />
          <button
            type="button"
            onClick={applyUrl}
            className="px-3.5 py-1.5 rounded-full font-sf-rounded text-[12px] font-semibold bg-[#007AFF] dark:bg-[#0A84FF] text-white hover:opacity-90 shrink-0"
          >
            Embed
          </button>
        </div>
      </div>
    );
  }

  const isInColumn = Boolean(card.parentColumnId);
  const hasCustomSurface = Boolean(resolveCardSurface(card.cardColor, isDark));

  return (
    <div className="w-full h-full flex flex-col rounded-[20px] overflow-hidden font-sf-pro">
      {hasEmbed && card.embedUrl ? (
        <div className="relative flex-1 min-h-0 bg-[#1C1C1E]">
          <iframe
            src={card.embedUrl}
            title={card.title || 'Embedded content'}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            className={`w-full h-full border-0 ${interactMode ? 'pointer-events-auto' : 'pointer-events-none'}`}
          />

          {/* Interaction / Drag Overlay */}
          {!interactMode && (
            <div className="absolute inset-0 bg-transparent flex items-end justify-end p-2.5">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setInteractMode(true);
                }}
                className="px-3 py-1 rounded-full font-sf-compact text-[11px] font-medium bg-black/60 text-white backdrop-blur-xl hover:bg-black/80 flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <SFClick className="w-3 h-3" />
                Interact
              </button>
            </div>
          )}
          {interactMode && (
            <div className="absolute top-2.5 right-2.5 z-10">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setInteractMode(false);
                }}
                className="px-3 py-1 rounded-full font-sf-compact text-[11px] font-medium bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-sm flex items-center gap-1"
              >
                <SFHandRaised className="w-3 h-3" />
                Drag Card
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className={`${isInColumn ? 'p-4' : 'p-5'} flex-1 flex flex-col min-h-0`}>
          <div className="flex items-center justify-between gap-2 mb-2.5 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-[#6E6E73] dark:text-[#98989D]">
              {card.favicon ? (
                <img
                  src={card.favicon}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-3.5 h-3.5 rounded-sm shrink-0"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <SFGlobe className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate font-sf-mono">{domainLabel}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {!isReadOnly && (
                <button
                  type="button"
                  title="Edit URL"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    setUrlDraft(card.url ?? '');
                    setEditingUrl(true);
                  }}
                  className="p-1 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D] transition-colors"
                >
                  <SFPencil className="w-3 h-3" />
                </button>
              )}
              {card.url && (
                <a
                  href={card.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open in new tab"
                  onPointerDown={(e) => e.stopPropagation()}
                  className="p-1 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.1] text-[#007AFF] dark:text-[#0A84FF] transition-colors"
                >
                  <SFExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          <SmartInput
            type="text"
            dir="auto"
            value={card.title ?? ''}
            readOnly={isReadOnly}
            onPointerDown={(e) => {
              if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
            }}
            onChange={(e) => updateCard(card.id, { title: e.target.value }, false)}
            onBlur={(e) => updateCard(card.id, { title: e.target.value }, true)}
            className="w-full bg-transparent font-sf-pro text-[14px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none mb-1.5 truncate shrink-0"
          />
          <SmartTextarea
            dir="auto"
            value={card.description ?? ''}
            readOnly={isReadOnly}
            rows={3}
            placeholder="Add bookmark notes…"
            onPointerDown={(e) => {
              if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
            }}
            onChange={(e) => updateCard(card.id, { description: e.target.value }, false)}
            onBlur={(e) => updateCard(card.id, { description: e.target.value }, true)}
            className="atelier-scroll flex-1 w-full resize-none bg-transparent font-sf-pro text-[12.5px] leading-[1.5] text-[#6E6E73] dark:text-[#98989D] placeholder:text-[#8E8E93] focus:outline-none"
          />
        </div>
      )}

      {hasEmbed && (
        <div
          className={`px-3.5 py-2 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2 shrink-0 ${
            hasCustomSurface ? '' : 'bg-white dark:bg-[#1C1C1E]'
          }`}
        >
          <span className="font-sf-pro text-[12px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
            {card.title || domainLabel}
          </span>
          <div onPointerDown={(e) => e.stopPropagation()} className="flex items-center gap-1 shrink-0">
            {!isReadOnly && (
              <button
                type="button"
                title="Change URL"
                onClick={() => {
                  setUrlDraft(card.url ?? '');
                  setEditingUrl(true);
                }}
                className="p-1 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D]"
              >
                <SFPencil className="w-3 h-3" />
              </button>
            )}
            {card.url && (
              <a
                href={card.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.1] text-[#007AFF] dark:text-[#0A84FF]"
              >
                <SFExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

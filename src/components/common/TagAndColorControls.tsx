import React, { useMemo, useState } from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { CardItem, WorkspaceTag } from '../../types/workspace';
import {
  COMPONENT_ACCENT_PRESETS,
  COMPONENT_SURFACE_PRESETS,
  isColorLight,
  isValidHex,
  normalizeHex,
  resolveCardSurface,
} from '../../utils/color';
import { ColorPickerPopover } from './ColorPicker';
import { SFCheck, SFPlus, SFTag, SFTrash } from '../icons/AppleIcons';

interface TagBadgesRowProps {
  tagIds?: string[];
  surfaceHex?: string;
  compact?: boolean;
  onTagClick?: (tagId: string) => void;
}

export const TagBadgesRow: React.FC<TagBadgesRowProps> = ({
  tagIds,
  surfaceHex,
  compact = false,
  onTagClick,
}) => {
  const { workspace } = useWorkspace();
  const resolvedTags = useMemo(() => {
    if (!tagIds || tagIds.length === 0 || !workspace.tags) return [];
    const map = new Map(workspace.tags.map((t) => [t.id, t]));
    return tagIds.map((id) => map.get(id)).filter((t): t is WorkspaceTag => Boolean(t));
  }, [tagIds, workspace.tags]);

  if (resolvedTags.length === 0) return null;

  const isCustomDark = surfaceHex && isValidHex(surfaceHex) && !isColorLight(surfaceHex);

  return (
    <div className="flex items-center flex-wrap gap-1">
      {resolvedTags.map((tag) => (
        <span
          key={tag.id}
          onClick={
            onTagClick
              ? (e) => {
                  e.stopPropagation();
                  onTagClick(tag.id);
                }
              : undefined
          }
          className={`inline-flex items-center gap-1 rounded-md font-sf-compact font-medium whitespace-nowrap ${
            compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
          } ${
            isCustomDark
              ? 'bg-white/15 text-white border border-white/15'
              : 'bg-black/[0.05] dark:bg-white/[0.09] text-[#3A3A3C] dark:text-[#E5E5EA] border border-black/[0.06] dark:border-white/[0.08]'
          } ${onTagClick ? 'cursor-pointer hover:opacity-80' : ''}`}
        >
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: tag.color }}
          />
          <span className="truncate max-w-[110px]">{tag.label}</span>
        </span>
      ))}
    </div>
  );
};

interface TagPickerPanelProps {
  selectedTagIds: string[];
  onToggleTag: (tagId: string) => void;
  title?: string;
  allowDelete?: boolean;
}

export const TagPickerPanel: React.FC<TagPickerPanelProps> = ({
  selectedTagIds,
  onToggleTag,
  title = 'Saved Tags (All Spaces)',
  allowDelete = false,
}) => {
  const { workspace, createTag, deleteTag, showToast } = useWorkspace();
  const [newLabel, setNewLabel] = useState('');
  const [newColor, setNewColor] = useState('#007AFF');
  const [colorPickerAnchor, setColorPickerAnchor] = useState<HTMLElement | null>(null);
  const tags = workspace.tags ?? [];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newLabel.trim();
    if (!clean) return;
    const tag = createTag(clean, newColor);
    if (!selectedTagIds.includes(tag.id)) {
      onToggleTag(tag.id);
    }
    setNewLabel('');
    showToast(`Saved tag "${tag.label}" across all spaces`);
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="space-y-2.5 font-sf-pro"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-sf-compact text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5">
          <SFTag className="w-3 h-3 text-[#007AFF] dark:text-[#0A84FF]" />
          {title}
        </span>
        <span className="font-sf-mono text-[10px] text-[#8E8E93]">{tags.length} saved</span>
      </div>

      {/* Existing Global Tags */}
      <div className="max-h-36 overflow-y-auto atelier-scroll flex flex-wrap gap-1.5">
        {tags.length === 0 ? (
          <p className="text-[11.5px] text-[#8E8E93] py-1">
            No saved tags yet. Create one below.
          </p>
        ) : (
          tags.map((tag) => {
            const active = selectedTagIds.includes(tag.id);
            return (
              <div
                key={tag.id}
                className={`inline-flex items-center gap-1 rounded-lg border transition-colors ${
                  active
                    ? 'bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 border-[#007AFF] dark:border-[#0A84FF] text-[#1D1D1F] dark:text-white'
                    : 'bg-white dark:bg-[#2C2C2E] border-black/[0.08] dark:border-white/[0.1] text-[#3A3A3C] dark:text-[#D1D1D6] hover:border-black/20 dark:hover:border-white/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleTag(tag.id)}
                  className="px-2 py-1 flex items-center gap-1.5 font-sf-compact text-[11.5px] font-medium"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: tag.color }}
                  />
                  <span>{tag.label}</span>
                  {active && <SFCheck className="w-2.5 h-2.5 text-[#007AFF] dark:text-[#0A84FF]" />}
                </button>
                {allowDelete && (
                  <button
                    type="button"
                    title={`Delete tag ${tag.label}`}
                    onClick={() => deleteTag(tag.id)}
                    className="pr-1.5 py-1 text-[#8E8E93] hover:text-[#FF3B30]"
                  >
                    <SFTrash className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Inline Create Global Tag */}
      <form onSubmit={handleCreate} className="flex items-center gap-1.5 pt-0.5">
        <button
          type="button"
          title="Pick tag color"
          onClick={(e) => {
            const target = e.currentTarget;
            setColorPickerAnchor((prev) => (prev ? null : target));
          }}
          className="w-6 h-6 rounded-lg border border-black/15 shrink-0 cursor-pointer flex items-center justify-center"
          style={{ backgroundColor: normalizeHex(newColor) }}
        />
        <ColorPickerPopover
          anchorEl={colorPickerAnchor}
          isOpen={Boolean(colorPickerAnchor)}
          value={normalizeHex(newColor)}
          title="Tag color"
          onChange={(hex) => setNewColor(hex)}
          onClose={() => setColorPickerAnchor(null)}
        />
        <input
          type="text"
          spellCheck
          dir="auto"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="New global tag…"
          className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-white dark:bg-[#2C2C2E] border border-black/[0.08] dark:border-white/[0.1] font-sf-compact text-[12px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#007AFF]"
        />
        <button
          type="submit"
          disabled={!newLabel.trim()}
          className="px-2.5 py-1 rounded-lg bg-[#007AFF] dark:bg-[#0A84FF] text-white font-sf-compact text-[11.5px] font-semibold flex items-center gap-1 disabled:opacity-40 shrink-0"
        >
          <SFPlus className="w-3 h-3" />
          Add
        </button>
      </form>
    </div>
  );
};

interface ComponentColorPanelProps {
  cards: CardItem[];
}

export const ComponentColorPanel: React.FC<ComponentColorPanelProps> = ({ cards }) => {
  const { workspace, updateCardsBatch, showToast } = useWorkspace();
  const isDark = workspace.theme === 'dark';
  const [customPicker, setCustomPicker] = useState<{
    mode: 'surface' | 'accent';
    anchor: HTMLElement;
  } | null>(null);
  if (cards.length === 0) return null;

  const first = cards[0];
  const currentSurface =
    first.cardColor ||
    (first.type === 'note'
      ? first.noteBg
      : first.type === 'comment'
      ? first.commentColor
      : first.type === 'section'
      ? first.sectionColor
      : undefined) ||
    '#FFFFFF';

  const currentAccent =
    first.accentColor ||
    (first.type === 'column'
      ? first.columnAccent
      : first.type === 'board'
      ? first.coverColor
      : undefined) ||
    '#007AFF';

  const applySurfaceColor = (hex?: string, commit = true) => {
    const patches: Record<string, Partial<CardItem>> = {};
    for (const c of cards) {
      const patch: Partial<CardItem> = { cardColor: hex };
      if (c.type === 'note') patch.noteBg = hex;
      else if (c.type === 'comment') patch.commentColor = hex ?? '#FEF7D6';
      else if (c.type === 'section') patch.sectionColor = hex ?? '#EFEFF4';
      patches[c.id] = patch;
    }
    updateCardsBatch(patches, commit);
  };

  const applyAccentColor = (hex?: string, commit = true) => {
    const patches: Record<string, Partial<CardItem>> = {};
    for (const c of cards) {
      const patch: Partial<CardItem> = { accentColor: hex };
      if (c.type === 'column') patch.columnAccent = hex ?? '#007AFF';
      else if (c.type === 'board') patch.coverColor = hex ?? '#1C1C1E';
      patches[c.id] = patch;
    }
    updateCardsBatch(patches, commit);
  };

  const resetAllColors = () => {
    const patches: Record<string, Partial<CardItem>> = {};
    for (const c of cards) {
      patches[c.id] = {
        cardColor: undefined,
        accentColor: undefined,
        ...(c.type === 'note' ? { noteBg: undefined } : {}),
        ...(c.type === 'comment' ? { commentColor: '#FEF7D6' } : {}),
        ...(c.type === 'section' ? { sectionColor: '#EFEFF4' } : {}),
        ...(c.type === 'column' ? { columnAccent: '#007AFF' } : {}),
        ...(c.type === 'board' ? { coverColor: '#1C1C1E' } : {}),
      };
    }
    updateCardsBatch(patches, true);
    showToast('Reset component colors');
  };

  return (
    <div onPointerDown={(e) => e.stopPropagation()} className="space-y-3 font-sf-pro">
      {/* Surface Fill Color */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-sf-compact text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
            Card Color
          </span>
          <button
            type="button"
            onClick={resetAllColors}
            className="font-sf-compact text-[10.5px] text-[#007AFF] dark:text-[#0A84FF] hover:underline"
          >
            Reset default
          </button>
        </div>

        <div className="flex items-center flex-wrap gap-1.5">
          {COMPONENT_SURFACE_PRESETS.map((preset) => {
            const active =
              (first.cardColor || first.noteBg || first.commentColor || first.sectionColor)?.toUpperCase() ===
              preset.hex;
            const previewColor =
              resolveCardSurface(preset.hex, isDark) ?? (isDark ? '#1C1C1E' : preset.hex);
            return (
              <button
                key={preset.hex}
                type="button"
                title={preset.label}
                onClick={() => applySurfaceColor(preset.hex)}
                className={`w-6 h-6 rounded-full border border-black/15 dark:border-white/20 transition-transform hover:scale-110 ${
                  active ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF] ring-offset-1' : ''
                }`}
                style={{ backgroundColor: previewColor }}
              />
            );
          })}

          <button
            type="button"
            title="Custom card color"
            onClick={(e) => {
              const target = e.currentTarget;
              setCustomPicker((prev) =>
                prev?.mode === 'surface' ? null : { mode: 'surface', anchor: target }
              );
            }}
            className="w-6 h-6 rounded-full border border-black/20 dark:border-white/25 cursor-pointer flex items-center justify-center text-[10px] font-bold shadow-2xs"
            style={{
              background:
                'conic-gradient(from 0deg, #FF3B30, #FF9500, #FFCC00, #34C759, #007AFF, #AF52DE, #FF3B30)',
            }}
          />
        </div>
      </div>

      {/* Accent / Header Highlight */}
      <div className="space-y-1.5">
        <span className="font-sf-compact text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
          Accent Stripe
        </span>
        <div className="flex items-center flex-wrap gap-1.5">
          {COMPONENT_ACCENT_PRESETS.map((preset) => {
            const active = (first.accentColor || first.columnAccent)?.toUpperCase() === preset.hex;
            return (
              <button
                key={preset.hex}
                type="button"
                title={preset.label}
                onClick={() => applyAccentColor(preset.hex)}
                className={`w-5 h-5 rounded-full border border-black/15 transition-transform hover:scale-110 ${
                  active ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF] ring-offset-1' : ''
                }`}
                style={{ backgroundColor: preset.hex }}
              />
            );
          })}
          <button
            type="button"
            title="Custom accent color"
            onClick={(e) => {
              const target = e.currentTarget;
              setCustomPicker((prev) =>
                prev?.mode === 'accent' ? null : { mode: 'accent', anchor: target }
              );
            }}
            className="w-5 h-5 rounded-full border border-black/20 dark:border-white/25 cursor-pointer"
            style={{
              background:
                'conic-gradient(from 90deg, #FF3B30, #FF9500, #FFCC00, #34C759, #007AFF, #AF52DE, #FF3B30)',
            }}
          />
        </div>
      </div>

      {customPicker && (
        <ColorPickerPopover
          anchorEl={customPicker.anchor}
          isOpen={Boolean(customPicker)}
          value={normalizeHex(customPicker.mode === 'surface' ? currentSurface : currentAccent)}
          title={customPicker.mode === 'surface' ? 'Card color' : 'Accent color'}
          onChange={(hex, commit) => {
            if (customPicker.mode === 'surface') applySurfaceColor(hex, commit);
            else applyAccentColor(hex, commit);
          }}
          onClose={() => setCustomPicker(null)}
        />
      )}
    </div>
  );
};

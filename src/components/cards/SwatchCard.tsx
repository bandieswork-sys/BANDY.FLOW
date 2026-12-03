import React, { useState } from 'react';
import { createId, useWorkspace } from '../../store/workspaceStore';
import { CardItem } from '../../types/workspace';
import { hexToFormats, isColorLight, normalizeHex } from '../../utils/color';
import { ColorPickerPopover } from '../common/ColorPicker';
import { SmartInput } from '../common/SmartInputs';
import { SFCopy, SFPlus, SFTrash } from '../icons/AppleIcons';

interface SwatchCardProps {
  card: CardItem;
}

export const SwatchCard: React.FC<SwatchCardProps> = ({ card }) => {
  const { updateCard, showToast, isReadOnly } = useWorkspace();
  const swatches = card.swatches ?? [{ id: 'sw-0', hex: '#007AFF', name: 'System Blue' }];
  const mode = card.swatchMode ?? 'palette';
  const [activePicker, setActivePicker] = useState<{ swId: string; anchor: HTMLElement } | null>(null);

  const copyValue = (val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    showToast(`Copied ${val}`);
  };

  const updateSwatch = (swId: string, patch: { hex?: string; name?: string }, commit = true) => {
    if (isReadOnly) return;
    updateCard(
      card.id,
      {
        swatches: swatches.map((s) => (s.id === swId ? { ...s, ...patch } : s)),
      },
      commit
    );
  };

  const addSwatch = () => {
    if (isReadOnly) return;
    updateCard(
      card.id,
      {
        swatches: [...swatches, { id: createId('sw'), hex: '#5856D6', name: 'System Indigo' }],
      },
      true
    );
  };

  const removeSwatch = (swId: string) => {
    if (isReadOnly || swatches.length <= 1) return;
    updateCard(card.id, { swatches: swatches.filter((s) => s.id !== swId) }, true);
  };

  const primary = swatches[0];
  const primaryFormats = hexToFormats(primary.hex);
  const activeSwatch = activePicker ? swatches.find((s) => s.id === activePicker.swId) ?? null : null;

  return (
    <div className="group/swatch w-full h-full flex flex-col p-5 overflow-hidden font-sf-pro">
      <div className="flex items-center justify-between gap-2 mb-3.5 shrink-0">
        <SmartInput
          type="text"
          dir="auto"
          value={card.title ?? ''}
          readOnly={isReadOnly}
          placeholder="Palette name…"
          onPointerDown={(e) => {
            if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
          }}
          onChange={(e) => updateCard(card.id, { title: e.target.value }, false)}
          onBlur={(e) => updateCard(card.id, { title: e.target.value }, true)}
          className="flex-1 min-w-0 bg-transparent font-sf-pro text-[14.5px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#8E8E93] focus:outline-none truncate"
        />
        {!isReadOnly && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="flex items-center gap-0.5 p-0.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] shrink-0"
          >
            <button
              type="button"
              onClick={() => updateCard(card.id, { swatchMode: 'single' }, true)}
              className={`px-2 py-0.5 rounded-full font-sf-compact text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                mode === 'single'
                  ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              Single
            </button>
            <button
              type="button"
              onClick={() => updateCard(card.id, { swatchMode: 'palette' }, true)}
              className={`px-2 py-0.5 rounded-full font-sf-compact text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                mode === 'palette'
                  ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              Strip
            </button>
          </div>
        )}
      </div>

      {mode === 'single' ? (
        <div className="flex-1 flex flex-col min-h-0 gap-2.5">
          <button
            type="button"
            disabled={isReadOnly}
            onClick={(e) => {
              if (isReadOnly) return;
              const target = e.currentTarget;
              setActivePicker((prev) =>
                prev?.swId === primary.id ? null : { swId: primary.id, anchor: target }
              );
            }}
            className={`relative flex-1 min-h-[68px] rounded-xl ring-1 ring-inset ring-black/[0.08] dark:ring-white/[0.12] flex items-end p-3 text-left transition-shadow ${
              isReadOnly ? 'cursor-default' : 'cursor-pointer hover:ring-[#007AFF]/60'
            }`}
            style={{ backgroundColor: primaryFormats.hex }}
          >
            <span
              className={`font-sf-compact text-[11.5px] font-medium ${
                isColorLight(primary.hex) ? 'text-[#1D1D1F]' : 'text-white'
              }`}
            >
              {primary.name || 'Click to pick'}
            </span>
          </button>
          <div className="grid grid-cols-1 gap-1.5 text-[11px] font-sf-mono tabular-nums">
            {[primaryFormats.hex, primaryFormats.rgb, primaryFormats.hsl].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => copyValue(val)}
                className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] text-left transition-colors"
              >
                <span className="truncate">{val}</span>
                <SFCopy className="w-3 h-3 opacity-50 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="atelier-scroll flex-1 overflow-y-auto space-y-3">
          {swatches.map((sw) => {
            const fmt = hexToFormats(sw.hex);
            return (
              <div key={sw.id} className="group flex items-center gap-3">
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={(e) => {
                    if (isReadOnly) return;
                    const target = e.currentTarget;
                    setActivePicker((prev) =>
                      prev?.swId === sw.id ? null : { swId: sw.id, anchor: target }
                    );
                  }}
                  className={`w-8 h-8 rounded-xl ring-1 ring-inset ring-black/[0.08] dark:ring-white/[0.12] shrink-0 transition-transform ${
                    isReadOnly ? 'cursor-default' : 'cursor-pointer hover:scale-105'
                  }`}
                  style={{ backgroundColor: fmt.hex }}
                  title="Pick color"
                />
                <div className="flex-1 min-w-0">
                  <SmartInput
                    type="text"
                    dir="auto"
                    value={sw.name}
                    readOnly={isReadOnly}
                    onPointerDown={(e) => {
                      if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
                    }}
                    onChange={(e) => updateSwatch(sw.id, { name: e.target.value })}
                    className="w-full bg-transparent font-sf-pro text-[13px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none truncate"
                  />
                  <div className="flex items-center gap-2.5 mt-0.5 text-[11px] font-sf-mono tabular-nums text-[#6E6E73] dark:text-[#98989D]">
                    <button
                      type="button"
                      onClick={() => copyValue(fmt.hex)}
                      title={`Copy ${fmt.hex}`}
                      className="hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors shrink-0 whitespace-nowrap"
                    >
                      {fmt.hex}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyValue(fmt.rgb)}
                      title={`Copy ${fmt.rgb}`}
                      className="hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors shrink-0 whitespace-nowrap"
                    >
                      RGB
                    </button>
                    <button
                      type="button"
                      onClick={() => copyValue(fmt.hsl)}
                      title={`Copy ${fmt.hsl}`}
                      className="hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors shrink-0 whitespace-nowrap"
                    >
                      HSL
                    </button>
                  </div>
                </div>
                {!isReadOnly && swatches.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSwatch(sw.id)}
                    className="hidden group-hover:flex p-1 text-[#8E8E93] hover:text-[#FF3B30] dark:hover:text-[#FF453A] transition-colors shrink-0"
                  >
                    <SFTrash className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
          {!isReadOnly && (
            <button
              type="button"
              onClick={addSwatch}
              className="hidden group-hover/swatch:flex w-full py-1.5 rounded-xl border border-dashed border-black/[0.12] dark:border-white/[0.14] font-sf-compact text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] hover:border-[#007AFF] hover:text-[#007AFF] dark:hover:border-[#0A84FF] dark:hover:text-[#0A84FF] items-center justify-center gap-1 transition-colors"
            >
              <SFPlus className="w-3 h-3" />
              Add swatch
            </button>
          )}
        </div>
      )}

      {!isReadOnly && activeSwatch && activePicker && (
        <ColorPickerPopover
          anchorEl={activePicker.anchor}
          isOpen={Boolean(activePicker && activeSwatch)}
          value={normalizeHex(activeSwatch.hex)}
          title={activeSwatch.name || 'Swatch color'}
          onChange={(hex, commit) => updateSwatch(activeSwatch.id, { hex }, commit)}
          onClose={() => setActivePicker(null)}
        />
      )}
    </div>
  );
};

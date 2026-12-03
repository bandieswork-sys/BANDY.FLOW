import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  STUDIO_COLOR_SWATCHES,
  hexToHsv,
  hsvToHex,
  isValidHex,
  normalizeHex,
} from '../../utils/color';

interface ColorPickerPopoverProps {
  anchorEl: HTMLElement | null;
  isOpen: boolean;
  value: string;
  onChange: (hex: string, commit: boolean) => void;
  onClose: () => void;
  title?: string;
}

const POPOVER_WIDTH = 236;
const POPOVER_HEIGHT = 276;

export const ColorPickerPopover: React.FC<ColorPickerPopoverProps> = ({
  anchorEl,
  isOpen,
  value,
  onChange,
  onClose,
  title = 'Color palette',
}) => {
  const normalized = normalizeHex(value);
  const [hsv, setHsv] = useState(() => hexToHsv(normalized));
  const [hexDraft, setHexDraft] = useState(normalized);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 16, top: 72 });

  const popoverRef = useRef<HTMLDivElement>(null);
  const svPadRef = useRef<HTMLDivElement>(null);
  const hueBarRef = useRef<HTMLDivElement>(null);
  const latestHexRef = useRef(normalized);
  const isDraggingRef = useRef(false);

  // Sync external color changes when not actively dragging
  useEffect(() => {
    if (isDraggingRef.current) return;
    const next = normalizeHex(value);
    latestHexRef.current = next;
    setHexDraft(next);
    setHsv((prev) => {
      const currentHex = hsvToHex(prev.h, prev.s, prev.v);
      if (currentHex === next) return prev;
      const parsed = hexToHsv(next);
      // Preserve hue when picking pure black/white/gray
      return {
        h: parsed.s === 0 ? prev.h : parsed.h,
        s: parsed.s,
        v: parsed.v,
      };
    });
  }, [value, isOpen]);

  const updatePosition = useCallback(() => {
    if (!anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;

    let left = rect.left;
    let top = rect.bottom + 8;

    // Prefer opening inward if anchor is near right edge
    if (rect.left + POPOVER_WIDTH > vw - margin) {
      if (rect.left - POPOVER_WIDTH - 10 >= margin) {
        left = rect.left - POPOVER_WIDTH - 10;
        top = rect.top;
      } else {
        left = vw - POPOVER_WIDTH - margin;
      }
    }

    // Flip above if too close to bottom dock
    if (top + POPOVER_HEIGHT > vh - margin) {
      if (rect.top - POPOVER_HEIGHT - 8 >= margin) {
        top = rect.top - POPOVER_HEIGHT - 8;
      } else {
        top = Math.max(margin, vh - POPOVER_HEIGHT - margin);
      }
    }

    left = Math.max(margin, Math.min(vw - POPOVER_WIDTH - margin, left));
    top = Math.max(margin, Math.min(vh - POPOVER_HEIGHT - margin, top));

    setPos({ left, top });
  }, [anchorEl]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, updatePosition]);

  // Outside click & Escape handling
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (anchorEl?.contains(target)) return;
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, anchorEl, onClose]);

  const applyHsv = useCallback(
    (nextHsv: { h: number; s: number; v: number }, commit: boolean) => {
      setHsv(nextHsv);
      const hex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
      latestHexRef.current = hex;
      setHexDraft(hex);
      onChange(hex, commit);
    },
    [onChange]
  );

  const updateSvFromPointer = useCallback(
    (clientX: number, clientY: number, commit: boolean) => {
      const el = svPadRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const s = Math.round(Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * 100);
      const v = Math.round(Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height)) * 100);
      applyHsv({ h: hsv.h, s, v }, commit);
    },
    [applyHsv, hsv.h]
  );

  const updateHueFromPointer = useCallback(
    (clientX: number, commit: boolean) => {
      const el = hueBarRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const h = Math.round(Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * 360);
      applyHsv({ h: h === 360 ? 359 : h, s: hsv.s, v: hsv.v }, commit);
    },
    [applyHsv, hsv.s, hsv.v]
  );

  if (!isOpen || !anchorEl || typeof document === 'undefined') return null;

  const pureHueColor = `hsl(${hsv.h}, 100%, 50%)`;
  const activeHex = hsvToHex(hsv.h, hsv.s, hsv.v);

  return createPortal(
    <div
      ref={popoverRef}
      data-color-picker-popover="true"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      style={{ left: pos.left, top: pos.top, width: POPOVER_WIDTH }}
      className="fixed z-[120] p-3 rounded-2xl bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_18px_48px_rgba(0,0,0,0.22)] font-sf-pro select-none"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-sf-compact text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D]">
          {title}
        </span>
        <span className="font-sf-mono text-[10.5px] text-[#8E8E93] tabular-nums">{activeHex}</span>
      </div>

      {/* 2D Saturation & Brightness Spectrum */}
      <div
        ref={svPadRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          isDraggingRef.current = true;
          updateSvFromPointer(e.clientX, e.clientY, false);
        }}
        onPointerMove={(e) => {
          if (!isDraggingRef.current) return;
          updateSvFromPointer(e.clientX, e.clientY, false);
        }}
        onPointerUp={(e) => {
          if (!isDraggingRef.current) return;
          isDraggingRef.current = false;
          updateSvFromPointer(e.clientX, e.clientY, true);
        }}
        onPointerCancel={() => {
          isDraggingRef.current = false;
        }}
        style={{ backgroundColor: pureHueColor }}
        className="relative w-full h-32 rounded-xl overflow-hidden cursor-crosshair touch-none ring-1 ring-inset ring-black/10 dark:ring-white/10"
      >
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to right, #FFFFFF, rgba(255,255,255,0))' }}
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to top, #000000, rgba(0,0,0,0))' }}
        />
        <div
          style={{
            left: `${hsv.s}%`,
            top: `${100 - hsv.v}%`,
            backgroundColor: activeHex,
          }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4),0_2px_6px_rgba(0,0,0,0.35)]"
        />
      </div>

      {/* Hue Slider */}
      <div
        ref={hueBarRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          isDraggingRef.current = true;
          updateHueFromPointer(e.clientX, false);
        }}
        onPointerMove={(e) => {
          if (!isDraggingRef.current) return;
          updateHueFromPointer(e.clientX, false);
        }}
        onPointerUp={(e) => {
          if (!isDraggingRef.current) return;
          isDraggingRef.current = false;
          updateHueFromPointer(e.clientX, true);
        }}
        onPointerCancel={() => {
          isDraggingRef.current = false;
        }}
        style={{
          background:
            'linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)',
        }}
        className="relative w-full h-3 mt-2.5 rounded-full cursor-ew-resize touch-none ring-1 ring-inset ring-black/10 dark:ring-white/10"
      >
        <div
          style={{
            left: `${(hsv.h / 360) * 100}%`,
            backgroundColor: pureHueColor,
          }}
          className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.35),0_2px_4px_rgba(0,0,0,0.3)]"
        />
      </div>

      {/* Curated Studio Swatches Grid */}
      <div className="grid grid-cols-8 gap-1.5 mt-3">
        {STUDIO_COLOR_SWATCHES.map((swatch) => {
          const isSelected = activeHex === swatch;
          return (
            <button
              key={swatch}
              type="button"
              title={swatch}
              onClick={() => {
                const parsed = hexToHsv(swatch);
                setHsv(parsed);
                latestHexRef.current = swatch;
                setHexDraft(swatch);
                onChange(swatch, true);
              }}
              style={{ backgroundColor: swatch }}
              className={`w-full aspect-square rounded-lg border border-black/15 dark:border-white/15 transition-transform hover:scale-110 ${
                isSelected ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF] ring-offset-1 dark:ring-offset-[#1C1C1E]' : ''
              }`}
            />
          );
        })}
      </div>

      {/* Hex Input */}
      <div className="mt-2.5 flex items-center gap-2">
        <span
          className="w-7 h-7 rounded-lg border border-black/15 dark:border-white/15 shrink-0"
          style={{ backgroundColor: activeHex }}
        />
        <input
          type="text"
          value={hexDraft}
          spellCheck={false}
          onChange={(e) => {
            const raw = e.target.value.toUpperCase();
            setHexDraft(raw);
            if (isValidHex(raw)) {
              const norm = normalizeHex(raw);
              const parsed = hexToHsv(norm);
              setHsv(parsed);
              latestHexRef.current = norm;
              onChange(norm, false);
            }
          }}
          onBlur={() => {
            if (isValidHex(hexDraft)) {
              const norm = normalizeHex(hexDraft);
              setHexDraft(norm);
              onChange(norm, true);
            } else {
              setHexDraft(activeHex);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && isValidHex(hexDraft)) {
              const norm = normalizeHex(hexDraft);
              setHexDraft(norm);
              onChange(norm, true);
              onClose();
            }
          }}
          placeholder="#007AFF"
          className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-black/[0.06] dark:border-white/[0.08] font-sf-mono text-[11.5px] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
        />
        <button
          type="button"
          onClick={onClose}
          className="px-2.5 py-1 rounded-lg bg-[#007AFF] dark:bg-[#0A84FF] text-white font-sf-compact text-[11px] font-semibold hover:opacity-90 transition-opacity shrink-0"
        >
          Done
        </button>
      </div>
    </div>,
    document.body
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { CardItem } from '../../types/workspace';
import { isColorLight, isValidHex, resolveCardSurface } from '../../utils/color';
import { proofreadHtml } from '../../utils/spellingGrammar';
import { SmartInput } from '../common/SmartInputs';
import {
  SFBold,
  SFCode,
  SFHeading,
  SFHighlighter,
  SFItalic,
  SFListBullet,
  SFPaintPalette,
  SFQuote,
  SFSpellcheck,
} from '../icons/AppleIcons';

interface NoteCardProps {
  card: CardItem;
  isSelected: boolean;
}

const NOTE_TINTS = [
  { label: 'Crisp White', value: '#FFFFFF' },
  { label: 'Warm Paper', value: '#FBF9F4' },
  { label: 'Soft Yellow', value: '#FEF7D6' },
  { label: 'Apple Mint', value: '#EAF6ED' },
  { label: 'Ice Blue', value: '#EBF4FF' },
  { label: 'Soft Lavender', value: '#F3EEFE' },
  { label: 'Graphite Ink', value: '#232326' },
];

const TEXT_COLORS = [
  { label: 'Default Ink', value: '#1D1D1F' },
  { label: 'Secondary Gray', value: '#6E6E73' },
  { label: 'System Blue', value: '#007AFF' },
  { label: 'System Red', value: '#FF3B30' },
  { label: 'System Green', value: '#34C759' },
];

export const NoteCard: React.FC<NoteCardProps> = ({ card, isSelected }) => {
  const { updateCard, isReadOnly, workspace, showToast } = useWorkspace();
  const editorRef = useRef<HTMLDivElement>(null);
  const [isEditingBody, setIsEditingBody] = useState(false);
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [grammarBadge, setGrammarBadge] = useState<string | null>(null);

  const isDark = workspace.theme === 'dark';
  const autoGrammar = workspace.autoGrammar ?? true;

  useEffect(() => {
    const el = editorRef.current;
    if (!el || isEditingBody) return;
    const html = card.contentHtml || '';
    if (el.innerHTML !== html) {
      el.innerHTML = html;
    }
  }, [card.contentHtml, isEditingBody]);

  const execFormat = (cmd: string, val?: string) => {
    if (isReadOnly) return;
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    if (editorRef.current) {
      updateCard(card.id, { contentHtml: editorRef.current.innerHTML }, true);
    }
  };

  const toggleInlineCode = () => {
    if (isReadOnly) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const text = sel.toString();
    if (!text) return;
    document.execCommand(
      'insertHTML',
      false,
      `<code class="px-1 py-0.5 rounded bg-black/[0.06] dark:bg-white/10 font-sf-mono text-[12px]">${text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code>`
    );
    if (editorRef.current) {
      updateCard(card.id, { contentHtml: editorRef.current.innerHTML }, true);
    }
  };

  const runProofreadOnNote = (announce = true) => {
    if (isReadOnly || !editorRef.current) return;
    const rawHtml = editorRef.current.innerHTML;
    const { fixedHtml, fixCount } = proofreadHtml(rawHtml);
    if (fixCount > 0 && fixedHtml !== rawHtml) {
      editorRef.current.innerHTML = fixedHtml;
      updateCard(card.id, { contentHtml: fixedHtml }, true);
      if (announce) {
        setGrammarBadge(`Fixed ${fixCount}`);
        window.setTimeout(() => setGrammarBadge(null), 2200);
        showToast(`Fixed ${fixCount} spelling & grammar issue${fixCount > 1 ? 's' : ''}`);
      }
    } else {
      updateCard(card.id, { contentHtml: rawHtml }, true);
      if (announce) {
        setGrammarBadge('Clean ✓');
        window.setTimeout(() => setGrammarBadge(null), 1800);
      }
    }
  };

  const rawBg = card.cardColor || card.noteBg;
  const bgTint = resolveCardSurface(rawBg, isDark);
  const hasLightSurface = Boolean(bgTint && isValidHex(bgTint) && isColorLight(bgTint));
  const hasDarkSurface = Boolean(bgTint && isValidHex(bgTint) && !isColorLight(bgTint));
  const isInColumn = Boolean(card.parentColumnId);

  return (
    <div
      className={`w-full h-full flex flex-col rounded-[20px] overflow-hidden transition-colors font-sf-pro ${
        hasDarkSurface ? 'card-contrast-dark text-[#F5F5F7]' : hasLightSurface ? 'card-contrast-light text-[#1D1D1F]' : ''
      }`}
      style={bgTint ? { backgroundColor: bgTint } : undefined}
    >
      {/* Inline Formatting Toolbar when selected or editing */}
      {!isReadOnly && (isSelected || isEditingBody) && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="flex items-center gap-0.5 px-3 py-1.5 border-b border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7]/85 dark:bg-[#2C2C2E]/85 backdrop-blur-md shrink-0 flex-wrap"
        >
          <button
            type="button"
            title="Bold"
            onMouseDown={(e) => {
              e.preventDefault();
              execFormat('bold');
            }}
            className="p-1 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#E5E5EA] transition-colors"
          >
            <SFBold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Italic"
            onMouseDown={(e) => {
              e.preventDefault();
              execFormat('italic');
            }}
            className="p-1 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#E5E5EA] transition-colors"
          >
            <SFItalic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Heading"
            onMouseDown={(e) => {
              e.preventDefault();
              execFormat('formatBlock', 'h3');
            }}
            className="p-1 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#E5E5EA] transition-colors"
          >
            <SFHeading className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Bullet List"
            onMouseDown={(e) => {
              e.preventDefault();
              execFormat('insertUnorderedList');
            }}
            className="p-1 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#E5E5EA] transition-colors"
          >
            <SFListBullet className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Quote"
            onMouseDown={(e) => {
              e.preventDefault();
              execFormat('formatBlock', 'blockquote');
            }}
            className="p-1 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#E5E5EA] transition-colors"
          >
            <SFQuote className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Inline Code"
            onMouseDown={(e) => {
              e.preventDefault();
              toggleInlineCode();
            }}
            className="p-1 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#E5E5EA] transition-colors"
          >
            <SFCode className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Highlight"
            onMouseDown={(e) => {
              e.preventDefault();
              execFormat('hiliteColor', '#FEF08A');
            }}
            className="p-1 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#E5E5EA] transition-colors"
          >
            <SFHighlighter className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            title="Check & Fix Spelling & Grammar"
            onMouseDown={(e) => {
              e.preventDefault();
              runProofreadOnNote(true);
            }}
            className="px-1.5 py-1 rounded-lg hover:bg-[#007AFF]/12 dark:hover:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] flex items-center gap-1 font-sf-compact text-[10.5px] font-semibold transition-colors"
          >
            <SFSpellcheck className="w-3.5 h-3.5" />
            {grammarBadge && <span>{grammarBadge}</span>}
          </button>

          <div className="w-px h-3.5 bg-black/[0.1] dark:bg-white/[0.12] mx-1" />

          {/* Text Color Dots */}
          <div className="flex items-center gap-1 px-0.5">
            {TEXT_COLORS.map((tc) => (
              <button
                key={tc.value}
                type="button"
                title={`Text: ${tc.label}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  execFormat('foreColor', tc.value);
                }}
                className="w-3 h-3 rounded-full border border-black/15 hover:scale-110 transition-transform"
                style={{ backgroundColor: tc.value }}
              />
            ))}
          </div>

          <div className="relative ml-auto">
            <button
              type="button"
              title="Card Tint"
              onClick={() => setShowBgPicker((v) => !v)}
              className="p-1 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#E5E5EA] transition-colors"
            >
              <SFPaintPalette className="w-3.5 h-3.5" />
            </button>
            {showBgPicker && (
              <div className="absolute right-0 top-full mt-1.5 z-30 flex items-center gap-1.5 p-2 rounded-full bg-white/90 dark:bg-[#2C2C2E]/95 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_12px_32px_rgba(0,0,0,0.14)]">
                {NOTE_TINTS.map((tint) => {
                  const previewColor =
                    resolveCardSurface(tint.value, isDark) ?? (isDark ? '#1C1C1E' : tint.value);
                  return (
                    <button
                      key={tint.value}
                      type="button"
                      title={tint.label}
                      onClick={() => {
                        updateCard(card.id, { noteBg: tint.value, cardColor: tint.value }, true);
                        setShowBgPicker(false);
                      }}
                      className={`w-4 h-4 rounded-full border ${
                        (card.cardColor || card.noteBg) === tint.value
                          ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF] border-transparent'
                          : 'border-black/15 dark:border-white/20'
                      }`}
                      style={{ backgroundColor: previewColor }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <div className={`${isInColumn ? 'p-4' : 'p-5'} flex-1 flex flex-col min-h-0 overflow-hidden`}>
        <SmartInput
          type="text"
          dir="auto"
          value={card.title ?? ''}
          readOnly={isReadOnly}
          placeholder="Note title…"
          onPointerDown={(e) => {
            if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
          }}
          onChange={(e) => updateCard(card.id, { title: e.target.value }, false)}
          onBlur={(e) => updateCard(card.id, { title: e.target.value }, true)}
          className={`w-full bg-transparent font-sf-pro font-semibold tracking-[-0.015em] placeholder:text-[#8E8E93] focus:outline-none shrink-0 ${
            hasDarkSurface
              ? 'text-white'
              : hasLightSurface
              ? 'text-[#1D1D1F]'
              : 'text-[#1D1D1F] dark:text-[#F5F5F7]'
          } ${isInColumn ? 'text-[14px] mb-1.5' : 'text-[15px] mb-2.5'}`}
        />
        <div
          ref={editorRef}
          dir="auto"
          spellCheck={true}
          contentEditable={!isReadOnly}
          suppressContentEditableWarning
          onPointerDown={(e) => {
            if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
          }}
          onFocus={() => setIsEditingBody(true)}
          onBlur={() => {
            setIsEditingBody(false);
            if (editorRef.current) {
              if (autoGrammar) {
                runProofreadOnNote(false);
              } else {
                updateCard(card.id, { contentHtml: editorRef.current.innerHTML }, true);
              }
            }
          }}
          className={`atelier-scroll flex-1 overflow-y-auto font-sf-pro text-[13px] leading-[1.6] focus:outline-none space-y-2 [&_b]:font-sf-pro [&_b]:font-semibold [&_strong]:font-sf-pro [&_strong]:font-semibold [&_h3]:font-sf-pro [&_h3]:text-[14px] [&_h3]:font-semibold [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ul]:space-y-1 [&_blockquote]:pl-3 [&_blockquote]:italic [&_code]:font-sf-mono [&_code]:text-[11.5px] [&_code]:bg-black/[0.05] dark:[&_code]:bg-white/10 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded-md ${
            hasDarkSurface
              ? 'text-[#E5E5EA] [&_b]:text-white [&_strong]:text-white [&_h3]:text-white [&_blockquote]:text-[#AEAEB2]'
              : hasLightSurface
              ? 'text-[#3A3A3C] [&_b]:text-[#1D1D1F] [&_strong]:text-[#1D1D1F] [&_h3]:text-[#1D1D1F] [&_blockquote]:text-[#6E6E73]'
              : 'text-[#3A3A3C] dark:text-[#D1D1D6] [&_b]:text-[#1D1D1F] dark:[&_b]:text-[#F5F5F7] [&_strong]:text-[#1D1D1F] dark:[&_strong]:text-[#F5F5F7] [&_h3]:text-[#1D1D1F] dark:[&_h3]:text-[#F5F5F7] [&_blockquote]:text-[#6E6E73] dark:[&_blockquote]:text-[#98989D]'
          }`}
        />
      </div>
    </div>
  );
};


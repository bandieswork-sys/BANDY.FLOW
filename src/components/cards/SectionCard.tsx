import React from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { CardItem } from '../../types/workspace';
import { isColorLight, isValidHex, resolveCardSurface } from '../../utils/color';
import { SmartInput } from '../common/SmartInputs';
import { SFFolderLock, SFMoveArrows } from '../icons/AppleIcons';

interface SectionCardProps {
  card: CardItem;
  isSelected: boolean;
}

const SECTION_TINTS = [
  { label: 'Neutral Gray', value: '#EFEFF4' },
  { label: 'Ice Blue', value: '#EAF4FF' },
  { label: 'Apple Mint', value: '#EAF6EE' },
  { label: 'Soft Lavender', value: '#F5F0FA' },
];

export const SectionCard: React.FC<SectionCardProps> = ({ card, isSelected }) => {
  const { updateCard, isReadOnly, workspace } = useWorkspace();
  const isDark = workspace.theme === 'dark';

  const rawFill = card.cardColor || card.sectionColor;
  const resolvedFill = resolveCardSurface(rawFill, isDark);
  const accentHex = card.accentColor && isValidHex(card.accentColor) ? card.accentColor : undefined;
  const hasLightCustom = Boolean(resolvedFill && isColorLight(resolvedFill));

  return (
    <div
      className="w-full h-full rounded-[24px] ring-1 ring-black/[0.06] dark:ring-white/[0.09] flex flex-col justify-between transition-colors font-sf-pro"
      style={{
        backgroundColor: resolvedFill
          ? `${resolvedFill}${isDark ? 'CC' : '78'}`
          : isDark
          ? 'rgba(255, 255, 255, 0.03)'
          : 'rgba(239, 239, 244, 0.5)',
        ...(accentHex ? { borderColor: accentHex, borderWidth: 1.5, borderStyle: 'solid' } : {}),
      }}
    >
      <div className="flex items-center justify-between gap-2 px-6 py-4">
        <SmartInput
          type="text"
          dir="auto"
          value={card.title ?? ''}
          readOnly={isReadOnly}
          placeholder="Section title…"
          onPointerDown={(e) => {
            if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
          }}
          onChange={(e) => updateCard(card.id, { title: e.target.value }, false)}
          onBlur={(e) => updateCard(card.id, { title: e.target.value }, true)}
          className={`flex-1 min-w-0 bg-transparent font-sf-pro text-[14px] font-semibold tracking-[-0.015em] focus:outline-none truncate ${
            hasLightCustom ? 'text-[#3A3A3C]' : 'text-[#3A3A3C] dark:text-[#AEAEB2]'
          }`}
        />

        {!isReadOnly && isSelected && (
          <div onPointerDown={(e) => e.stopPropagation()} className="flex items-center gap-1.5 shrink-0">
            {SECTION_TINTS.map((t) => {
              const previewColor =
                resolveCardSurface(t.value, isDark) ?? (isDark ? '#202024' : t.value);
              return (
                <button
                  key={t.value}
                  type="button"
                  title={t.label}
                  onClick={() => updateCard(card.id, { sectionColor: t.value, cardColor: t.value }, true)}
                  className={`w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/20 ${
                    (card.cardColor || card.sectionColor) === t.value
                      ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF]'
                      : ''
                  }`}
                  style={{ backgroundColor: previewColor }}
                />
              );
            })}
            <button
              type="button"
              title={
                card.moveContents
                  ? 'Moving section also moves enclosed cards'
                  : 'Moving section moves frame only'
              }
              onClick={() => updateCard(card.id, { moveContents: !card.moveContents }, true)}
              className={`ml-1 px-2.5 py-0.5 rounded-full font-sf-compact text-[10.5px] font-medium flex items-center gap-1 transition-colors ${
                card.moveContents
                  ? 'bg-[#007AFF]/15 text-[#007AFF] dark:bg-[#0A84FF]/20 dark:text-[#0A84FF]'
                  : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              {card.moveContents ? <SFMoveArrows className="w-3 h-3" /> : <SFFolderLock className="w-3 h-3" />}
              {card.moveContents ? 'Group Move' : 'Frame Only'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

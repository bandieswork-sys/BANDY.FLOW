import React from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { CardItem } from '../../types/workspace';
import { isColorLight, isValidHex, resolveCardSurface } from '../../utils/color';
import { SmartInput, SmartTextarea } from '../common/SmartInputs';
import { SFBubbleLeft, SFCheckCircle, SFCircle } from '../icons/AppleIcons';

interface CommentCardProps {
  card: CardItem;
}

const STICKY_COLORS = [
  { label: 'Warm Yellow', value: '#FEF7D6' },
  { label: 'Apple Mint', value: '#EAF6ED' },
  { label: 'Ice Blue', value: '#EBF4FF' },
  { label: 'Soft Rose', value: '#FDECEC' },
];

export const CommentCard: React.FC<CommentCardProps> = ({ card }) => {
  const { updateCard, isReadOnly, workspace } = useWorkspace();
  const isDark = workspace.theme === 'dark';

  const rawColor = card.cardColor || card.commentColor || '#FEF7D6';
  const appliedColor = resolveCardSurface(rawColor, isDark);

  const hasDarkSurface = Boolean(appliedColor && isValidHex(appliedColor) && !isColorLight(appliedColor));
  const hasLightSurface = Boolean(appliedColor && isValidHex(appliedColor) && isColorLight(appliedColor));

  return (
    <div
      className={`group/comment w-full h-full flex flex-col p-[18px] rounded-[20px] transition-opacity font-sf-pro ${
        card.resolved ? 'opacity-65' : ''
      } ${hasDarkSurface ? 'card-contrast-dark' : hasLightSurface ? 'card-contrast-light' : ''}`}
      style={appliedColor ? { backgroundColor: appliedColor } : undefined}
    >
      <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <SFBubbleLeft className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D] shrink-0" />
          <SmartInput
            type="text"
            dir="auto"
            value={card.author ?? 'Reviewer'}
            readOnly={isReadOnly}
            onPointerDown={(e) => {
              if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
            }}
            onChange={(e) => updateCard(card.id, { author: e.target.value }, false)}
            onBlur={(e) => updateCard(card.id, { author: e.target.value }, true)}
            className="flex-1 min-w-0 bg-transparent font-sf-rounded text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none truncate"
          />
          <span className="font-sf-compact text-[11px] text-[#6E6E73] dark:text-[#8E8E93] shrink-0 whitespace-nowrap">
            {card.timestamp || 'Now'}
          </span>
        </div>

        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`items-center gap-1 shrink-0 ${
            card.resolved
              ? 'flex'
              : 'hidden group-hover/comment:flex group-focus-within/comment:flex'
          }`}
        >
          {!isReadOnly && (
            <div className="flex items-center gap-1 mr-0.5">
              {STICKY_COLORS.map((c) => {
                const previewColor =
                  resolveCardSurface(c.value, isDark) ?? (isDark ? '#1C1C1E' : c.value);
                return (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    onClick={() =>
                      updateCard(card.id, { commentColor: c.value, cardColor: c.value }, true)
                    }
                    className={`w-2.5 h-2.5 rounded-full border border-black/15 dark:border-white/20 ${
                      (card.cardColor || card.commentColor) === c.value
                        ? 'ring-1 ring-[#007AFF] dark:ring-[#0A84FF]'
                        : ''
                    }`}
                    style={{ backgroundColor: previewColor }}
                  />
                );
              })}
            </div>
          )}
          <button
            type="button"
            disabled={isReadOnly}
            title={card.resolved ? 'Reopen comment' : 'Mark resolved'}
            onClick={() => updateCard(card.id, { resolved: !card.resolved }, true)}
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full font-sf-compact text-[10.5px] font-medium transition-colors ${
              card.resolved
                ? 'bg-[#34C759]/15 text-[#248A3D] dark:bg-[#30D158]/20 dark:text-[#30D158]'
                : 'hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D]'
            }`}
          >
            {card.resolved ? (
              <SFCheckCircle className="w-3.5 h-3.5" />
            ) : (
              <SFCircle className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      <SmartTextarea
        dir="auto"
        value={card.commentText ?? ''}
        readOnly={isReadOnly}
        placeholder="Write feedback or sticky note…"
        onPointerDown={(e) => {
          if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
        }}
        onChange={(e) => updateCard(card.id, { commentText: e.target.value }, false)}
        onBlur={(e) => updateCard(card.id, { commentText: e.target.value }, true)}
        className={`atelier-scroll flex-1 w-full resize-none bg-transparent font-sf-pro text-[13px] leading-[1.55] text-[#1D1D1F] dark:text-[#E5E5EA] placeholder:text-[#8E8E93] focus:outline-none ${
          card.resolved ? 'line-through' : ''
        }`}
      />
    </div>
  );
};

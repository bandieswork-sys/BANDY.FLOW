import React from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { getColumnChildren } from '../../utils/geometry';
import { getCachedMediaUrl } from '../../utils/storage';

export const PrintBoardView: React.FC = () => {
  const { activeBoard, boardCards, workspace } = useWorkspace();
  const columns = boardCards.filter((c) => c.type === 'column');
  const freeform = boardCards.filter((c) => c.type !== 'column' && !c.parentColumnId);

  return (
    <div className="hidden print-only-board p-6 bg-white text-[#1D1D1F]">
      <div className="border-b border-[#E5E5EA] pb-4 mb-6">
        <h1 className="text-2xl font-bold tracking-tight">{activeBoard.title}</h1>
        <p className="text-xs text-[#6E6E73] mt-1">
          Atelier Board Print Sheet · {boardCards.length} items
        </p>
      </div>

      {columns.length > 0 && (
        <div className="mb-8 space-y-6">
          {columns.map((col) => {
            const children = getColumnChildren(col.id, workspace.cards);
            return (
              <div key={col.id} className="border border-[#E5E5EA] rounded-2xl p-4 break-inside-avoid">
                <h2 className="text-sm font-semibold mb-3">
                  Column: {col.title || 'Untitled'} ({children.length})
                </h2>
                <div className="grid grid-cols-3 gap-3">
                  {children.map((child) => (
                    <div key={child.id} className="border border-[#E5E5EA] rounded-xl p-3 text-xs">
                      <p className="font-semibold mb-1">{child.title || child.type}</p>
                      {child.contentHtml && (
                        <div
                          className="text-[#3A3A3C]"
                          dangerouslySetInnerHTML={{ __html: child.contentHtml }}
                        />
                      )}
                      {child.tasks && (
                        <ul className="space-y-1">
                          {child.tasks.map((t) => (
                            <li key={t.id}>
                              {t.done ? '☑' : '☐'} {t.text}
                            </li>
                          ))}
                        </ul>
                      )}
                      {child.url && <p className="text-[#007AFF] break-all">{child.url}</p>}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        {freeform.map((card) => {
          const imgSrc = getCachedMediaUrl(card.imageSrc) || card.imageSrc;
          return (
            <div key={card.id} className="border border-[#E5E5EA] rounded-2xl p-3 break-inside-avoid">
              {card.type === 'image' && imgSrc && !imgSrc.startsWith('idb://') && (
                <img
                  src={imgSrc}
                  alt={card.caption || 'Reference'}
                  className="w-full h-40 object-cover rounded-xl mb-2"
                />
              )}
              <p className="text-xs font-semibold mb-1">
                {card.title || card.caption || card.fileName || card.author || card.type}
              </p>
              {card.contentHtml && (
                <div
                  className="text-xs text-[#3A3A3C]"
                  dangerouslySetInnerHTML={{ __html: card.contentHtml }}
                />
              )}
              {card.swatches && (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {card.swatches.map((sw) => (
                    <span key={sw.id} className="text-[10px] font-mono">
                      {sw.hex}
                    </span>
                  ))}
                </div>
              )}
              {card.commentText && <p className="text-xs text-[#3A3A3C]">{card.commentText}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

import React from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { ArrowHead, Connection, CurveStyle, PortSide } from '../../types/workspace';
import {
  computeArrowPath,
  getCardCanvasRect,
  getPortPosition,
  inferBestPortPair,
  Point,
} from '../../utils/geometry';

export interface DraftArrowState {
  fromCardId?: string;
  fromPort?: PortSide;
  fromPoint: Point;
  toCardId?: string;
  toPort?: PortSide;
  toPoint: Point;
}

interface ArrowLayerProps {
  draftArrow: DraftArrowState | null;
}

function renderHeadShape(
  type: ArrowHead,
  pt: Point,
  angleRad: number,
  color: string,
  strokeWidth: number
) {
  if (type === 'none') return null;
  const deg = (angleRad * 180) / Math.PI;
  const size = Math.max(8, strokeWidth * 3.4);

  if (type === 'dot') {
    return (
      <circle
        cx={pt.x}
        cy={pt.y}
        r={Math.max(3.5, strokeWidth * 1.7)}
        fill={color}
      />
    );
  }

  if (type === 'diamond') {
    return (
      <polygon
        points={`0,0 ${-size * 0.7},${-size * 0.45} ${-size * 1.4},0 ${-size * 0.7},${size * 0.45}`}
        fill={color}
        transform={`translate(${pt.x}, ${pt.y}) rotate(${deg})`}
      />
    );
  }

  // Classic sharp arrow head
  return (
    <polygon
      points={`0,0 ${-size},${-size * 0.5} ${-size * 0.78},0 ${-size},${size * 0.5}`}
      fill={color}
      transform={`translate(${pt.x}, ${pt.y}) rotate(${deg})`}
    />
  );
}

function getDashArray(style: Connection['lineStyle'], width: number): string | undefined {
  if (style === 'dashed') return `${width * 4} ${width * 2.5}`;
  if (style === 'dotted') return `${width * 1.1} ${width * 2.5}`;
  return undefined;
}

export const ArrowLayer: React.FC<ArrowLayerProps> = ({ draftArrow }) => {
  const {
    workspace,
    boardConnections,
    selectedConnectionId,
    setSelectedConnectionId,
    setSelectedCardIds,
  } = useWorkspace();

  return (
    <svg
      shapeRendering="geometricPrecision"
      className="absolute top-0 left-0 overflow-visible pointer-events-none"
      style={{ width: 1, height: 1, zIndex: 999 }}
    >
      {boardConnections.map((conn) => {
        const fromCard = conn.fromCardId ? workspace.cards[conn.fromCardId] : undefined;
        const toCard = conn.toCardId ? workspace.cards[conn.toCardId] : undefined;
        const fromRect = fromCard ? getCardCanvasRect(fromCard, workspace.cards) : undefined;
        const toRect = toCard ? getCardCanvasRect(toCard, workspace.cards) : undefined;

        let fromPort = conn.fromPort;
        let toPort = conn.toPort;
        if (fromRect && toRect && (!fromPort || !toPort)) {
          const pair = inferBestPortPair(fromRect, toRect);
          fromPort = fromPort ?? pair.fromPort;
          toPort = toPort ?? pair.toPort;
        }

        const fromPt = fromRect
          ? getPortPosition(fromRect, fromPort ?? 'right', fromCard?.rotation ?? 0)
          : { x: conn.fromX ?? 0, y: conn.fromY ?? 0 };
        const toPt = toRect
          ? getPortPosition(toRect, toPort ?? 'left', toCard?.rotation ?? 0)
          : { x: conn.toX ?? 100, y: conn.toY ?? 100 };

        const computed = computeArrowPath(fromPt, fromPort, toPt, toPort, conn.curveStyle);
        const isSelected = selectedConnectionId === conn.id;
        const strokeColor = isSelected ? '#007AFF' : conn.color;

        return (
          <g key={conn.id} className="pointer-events-auto">
            {/* Invisible thick hit target for easy clicking */}
            <path
              d={computed.d}
              fill="none"
              stroke="transparent"
              strokeWidth={16}
              className="cursor-pointer"
              onPointerDown={(e) => {
                e.stopPropagation();
                setSelectedConnectionId(conn.id);
                setSelectedCardIds([]);
              }}
            />

            {isSelected && (
              <path
                d={computed.d}
                fill="none"
                stroke="rgba(0, 122, 255, 0.25)"
                strokeWidth={conn.strokeWidth + 6}
                strokeLinecap="round"
              />
            )}

            <path
              d={computed.d}
              fill="none"
              stroke={strokeColor}
              strokeWidth={conn.strokeWidth}
              strokeDasharray={getDashArray(conn.lineStyle, conn.strokeWidth)}
              strokeLinecap="round"
              className="pointer-events-none"
            />

            {renderHeadShape(conn.startHead, fromPt, computed.startAngle, strokeColor, conn.strokeWidth)}
            {renderHeadShape(conn.endHead, toPt, computed.endAngle, strokeColor, conn.strokeWidth)}

            {conn.label && (
              <g
                transform={`translate(${computed.midpoint.x}, ${computed.midpoint.y})`}
                className="cursor-pointer"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setSelectedConnectionId(conn.id);
                  setSelectedCardIds([]);
                }}
              >
                <rect
                  x={-(conn.label.length * 3.8 + 10)}
                  y={-11}
                  width={conn.label.length * 7.6 + 20}
                  height={22}
                  rx={11}
                  className="fill-white dark:fill-[#1C1C1E] stroke-black/[0.08] dark:stroke-white/[0.14]"
                  strokeWidth={1}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-[11px] font-medium fill-[#1D1D1F] dark:fill-[#F5F5F7] select-none"
                >
                  {conn.label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Live Draft Connection Preview */}
      {draftArrow && (() => {
        const computed = computeArrowPath(
          draftArrow.fromPoint,
          draftArrow.fromPort,
          draftArrow.toPoint,
          draftArrow.toPort,
          'bezier' as CurveStyle
        );
        return (
          <g>
            <path
              d={computed.d}
              fill="none"
              stroke="#007AFF"
              strokeWidth={2.5}
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
            {renderHeadShape('arrow', draftArrow.toPoint, computed.endAngle, '#007AFF', 2.5)}
          </g>
        );
      })()}
    </svg>
  );
};

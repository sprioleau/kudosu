import { useMemo } from "react";
import type { IKillerCage } from "@/lib/puzzles";
import { getCageOutlines } from "@/utils";

export type TMiniCellTone =
  "row" | "column" | "box" | "area" | "match" | "selected" | "wrong" | "hint";

export interface IMiniCell {
  value?: number;
  /** Filled in by the player rather than given at the start. */
  entered?: boolean;
  notes?: number[];
  tone?: TMiniCellTone;
}

interface IProps {
  /** 9 draws a full board split into boxes; 3 draws a single box, zoomed in. */
  size: 3 | 9;
  /** Cells by 0-based index, row by row. Cells left out are empty. */
  cells: Record<number, IMiniCell>;
  cages?: IKillerCage[];
  /** What the diagram shows, for screen readers. */
  label: string;
}

const NOTE_DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const BOX_IDS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

/** A small, static picture of a board for the How to Play pages. Drawn live so it follows the theme. */
export default function MiniBoard({ size, cells, cages, label }: IProps) {
  const outlines = useMemo(() => getCageOutlines(cages, size), [cages, size]);

  const renderCell = (index: number) => {
    const cell = cells[index] ?? {};
    const outline = outlines[index + 1];
    return (
      <div
        key={index}
        className="mini-board__cell cell"
        data-tone={cell.tone}
        data-entered={cell.entered}
        data-has-cage={Boolean(outline)}
      >
        {outline && (
          <span
            className="cell__cage"
            data-top={outline.top}
            data-right={outline.right}
            data-bottom={outline.bottom}
            data-left={outline.left}
            data-has-sum={outline.sum !== undefined}
            data-sum-digits={String(outline.sum ?? "").length}
          />
        )}
        {outline?.sum !== undefined && <span className="cell__cage-sum">{outline.sum}</span>}
        {cell.value !== undefined && <span className="mini-board__value">{cell.value}</span>}
        {cell.value === undefined && cell.notes && (
          <span className="mini-board__notes">
            {NOTE_DIGITS.map((digit) => (
              <span
                key={digit}
                data-is-visible={cell.notes?.includes(digit)}
              >
                {digit}
              </span>
            ))}
          </span>
        )}
      </div>
    );
  };

  const indexes = (box: number) =>
    Array.from({ length: 9 }, (_, i) => {
      const row = Math.floor(box / 3) * 3 + Math.floor(i / 3);
      const col = (box % 3) * 3 + (i % 3);
      return row * 9 + col;
    });

  return (
    <div
      className="mini-board"
      data-size={size}
      role="img"
      aria-label={label}
    >
      {size === 3 ? (
        <div className="mini-board__box">{BOX_IDS.map(renderCell)}</div>
      ) : (
        BOX_IDS.map((box) => (
          <div
            key={box}
            className="mini-board__box"
          >
            {indexes(box).map(renderCell)}
          </div>
        ))
      )}
    </div>
  );
}

import { createRef, useCallback, useEffect } from "react";
import useGameStore, { EGameResult } from "@/store";
import useSettingsStore from "@/store/settings";
import {
  getCellButtonClasses,
  getIsTruthyEqual,
  getNumberOptions,
  handleSelectCellWithKeyboard,
} from "@/utils";
import type { IPuzzleCell } from "@/utils/getBoard";
import type { ICellCageOutline } from "@/utils/getCageOutlines";

export interface IProps {
  key: number;
  cell: IPuzzleCell;
  /** Killer Sudoku: how this cell's part of its cage outline is drawn. */
  cageOutline?: ICellCageOutline;
}

const Cell = ({ cell, cageOutline }: IProps) => {
  const selectCell = useGameStore((s) => s.selectCell);
  const selectedCell = useGameStore((s) => s.selectedCell);
  const selectNumberOption = useGameStore((s) => s.selectNumberOption);
  const navigateToNextCell = useGameStore((s) => s.navigateToNextCell);
  const isPaused = useGameStore((s) => s.isPaused);
  const result = useGameStore((s) => s.result);
  const highlightArea = useSettingsStore((s) => s.highlightArea);
  const highlightMatching = useSettingsStore((s) => s.highlightMatching);
  const cellRef = createRef<HTMLButtonElement>();

  useEffect(() => {
    if (!cellRef.current) return;
    if (cell.key === selectedCell?.key) cellRef.current.focus();
  }, [selectedCell, cell.key, cellRef]);

  const { row, col, region, value, isCorrect, isGiven, notes } = cell;

  const selectedRow = selectedCell?.row;
  const selectedCol = selectedCell?.col;
  const selectedRegion = selectedCell?.region;
  const selectedValue = selectedCell?.value;

  const handleSelectCell = useCallback(() => selectCell(cell), [cell, selectCell]);

  const handleKeyDownSelectCell = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      handleSelectCellWithKeyboard(e, { selectedCell, navigateToNextCell, selectNumberOption });
    },
    [selectedCell, navigateToNextCell, selectNumberOption],
  );

  const shouldShowNotes = !isGiven && value == null;
  const shouldShowValue = !isPaused || result === EGameResult.Win || import.meta.env.DEV;
  const numberOptions = getNumberOptions();

  return (
    <li
      className="cell"
      data-has-cage={Boolean(cageOutline)}
    >
      {cageOutline && (
        <span
          className="cell__cage"
          aria-hidden="true"
          data-top={cageOutline.top}
          data-right={cageOutline.right}
          data-bottom={cageOutline.bottom}
          data-left={cageOutline.left}
          data-has-sum={cageOutline.sum !== undefined}
          data-sum-digits={String(cageOutline.sum ?? "").length}
        >
          {cageOutline.cornerTopLeft && (
            <span
              className="cell__cage-corner"
              data-corner="top-left"
            />
          )}
          {cageOutline.cornerTopRight && (
            <span
              className="cell__cage-corner"
              data-corner="top-right"
            />
          )}
          {cageOutline.cornerBottomLeft && (
            <span
              className="cell__cage-corner"
              data-corner="bottom-left"
            />
          )}
          {cageOutline.cornerBottomRight && (
            <span
              className="cell__cage-corner"
              data-corner="bottom-right"
            />
          )}
        </span>
      )}
      {cageOutline?.sum !== undefined && (
        <span
          className="cell__cage-sum"
          data-testid="cage-sum"
        >
          {cageOutline.sum}
        </span>
      )}
      <button
        type="button"
        ref={cellRef}
        className={getCellButtonClasses({ cell, selectedCell })}
        data-row={row}
        data-col={col}
        data-region={region % 2 === 0 ? "even" : "odd"}
        data-row-selected={highlightArea && getIsTruthyEqual(row, selectedRow)}
        data-col-selected={highlightArea && getIsTruthyEqual(col, selectedCol)}
        data-region-selected={highlightArea && getIsTruthyEqual(region, selectedRegion)}
        data-value-selected={highlightMatching && getIsTruthyEqual(value, selectedValue)}
        data-value-incorrect={value && !isCorrect && !isGiven}
        onClick={handleSelectCell}
        onKeyDown={handleKeyDownSelectCell}
      >
        {shouldShowValue &&
          (shouldShowNotes ? (
            <ol className="cell__notes">
              {numberOptions.map((number: number) => (
                <div
                  key={number}
                  className="cell__note"
                  data-is-visible={notes.includes(number)}
                >
                  {number}
                </div>
              ))}
            </ol>
          ) : (
            value
          ))}
      </button>
    </li>
  );
};

export default Cell;

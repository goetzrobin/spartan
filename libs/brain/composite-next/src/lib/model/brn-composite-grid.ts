import { BRN_COMPOSITE_NO_INDEX, brnCompositeSearch } from './brn-composite-list';
import type { BrnCompositeGridItemSize, BrnCompositeKey } from './brn-composite-model';

export type BrnCompositeCellMap = readonly (number | null)[];

export type BrnCompositeCorner = 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';

export type BrnCompositeGridLoop = (previousIndex: number, nextIndex: number) => number | null;

export interface BrnCompositeLoopAsk {
	readonly kind: 'ask';
	readonly previousIndex: number;
	readonly nextIndex: number;
}

export type BrnCompositeGridOutcome = number | BrnCompositeLoopAsk;

export interface BrnCompositeGridMove {
	readonly key: BrnCompositeKey;
	readonly both: boolean;
	readonly loopFocus: boolean;
	readonly rtl: boolean;
	readonly cols: number;
	readonly blocked: readonly boolean[];
	readonly minIndex: number;
	readonly maxIndex: number;
	readonly prevIndex: number;
	readonly loop: BrnCompositeGridLoop;
}

const UNIT_SIZE: BrnCompositeGridItemSize = { width: 1, height: 1 };

export function brnCompositeUnitSizes(count: number): readonly BrnCompositeGridItemSize[] {
	return Array.from({ length: count }, () => UNIT_SIZE);
}

function cellsOf(start: number, size: BrnCompositeGridItemSize, cols: number): number[] {
	const cells: number[] = [];
	for (let column = 0; column < size.width; column += 1) {
		for (let row = 0; row < size.height; row += 1) cells.push(start + column + row * cols);
	}
	return cells;
}

function fits(
	cellMap: readonly (number | null | undefined)[],
	cells: readonly number[],
	start: number,
	size: BrnCompositeGridItemSize,
	cols: number,
): boolean {
	return (start % cols) + size.width <= cols && cells.every((cell) => (cellMap[cell] ?? null) === null);
}

export function brnCompositeCellMap(
	sizes: readonly BrnCompositeGridItemSize[],
	cols: number,
	dense: boolean,
): BrnCompositeCellMap {
	const cellMap: (number | null)[] = [];
	let start = 0;
	for (const [index, size] of sizes.entries()) {
		if (size.width > cols) {
			throw new RangeError(
				`brnCompositeCellMap: item ${index} is ${size.width} columns wide in a grid of ${cols}. ` +
					'An item wider than the grid has no row to fit in. ' +
					`Fix: make its \`itemSizes\` width ${cols} or less, or raise \`cols\`.`,
			);
		}
		if (dense) start = 0;
		while (!fits(cellMap, cellsOf(start, size, cols), start, size, cols)) start += 1;
		for (const cell of cellsOf(start, size, cols)) cellMap[cell] = index;
	}
	return Array.from(cellMap, (cell) => cell ?? null);
}

export function brnCompositeCornerCell(
	index: number,
	sizes: readonly BrnCompositeGridItemSize[],
	cellMap: BrnCompositeCellMap,
	cols: number,
	corner: BrnCompositeCorner,
): number {
	if (index === BRN_COMPOSITE_NO_INDEX) return BRN_COMPOSITE_NO_INDEX;
	const first = cellMap.indexOf(index);
	const size = sizes[index] ?? UNIT_SIZE;
	switch (corner) {
		case 'top-start': {
			return first;
		}
		case 'top-end': {
			return first + size.width - 1;
		}
		case 'bottom-start': {
			return first + (size.height - 1) * cols;
		}
		case 'bottom-end': {
			return cellMap.lastIndexOf(index);
		}
	}
}

function outside(move: BrnCompositeGridMove, index: number): boolean {
	return index < 0 || index >= move.blocked.length;
}

function seek(move: BrnCompositeGridMove, from: number, decrement: boolean, amount: number): number {
	return brnCompositeSearch(move.blocked.length, (index) => move.blocked[index] ?? false, { from, decrement, amount });
}

function rowOf(index: number, cols: number): number {
	return Math.floor(index / cols);
}

function loopedUp(move: BrnCompositeGridMove): number {
	const { cols, maxIndex, prevIndex } = move;
	const column = prevIndex % cols;
	const lastColumn = maxIndex % cols;
	const offset = maxIndex - (lastColumn - column);
	if (lastColumn === column) return maxIndex;
	return lastColumn > column ? offset : offset - cols;
}

function looped(move: BrnCompositeGridMove, nextIndex: number): BrnCompositeGridOutcome {
	return move.loop(move.prevIndex, nextIndex) ?? { kind: 'ask', previousIndex: move.prevIndex, nextIndex };
}

function vertical(move: BrnCompositeGridMove, up: boolean): BrnCompositeGridOutcome {
	const { cols, maxIndex, minIndex, prevIndex } = move;
	if (prevIndex === BRN_COMPOSITE_NO_INDEX) return up ? maxIndex : minIndex;
	const stepped = seek(move, prevIndex, up, cols);
	if (!move.loopFocus) return stepped;
	if (up && (prevIndex - cols < minIndex || stepped < 0)) return looped(move, loopedUp(move));
	if (!up && prevIndex + cols > maxIndex) return looped(move, seek(move, (prevIndex % cols) - cols, false, cols));
	return stepped;
}

function rowStart(move: BrnCompositeGridMove): number {
	return move.prevIndex - (move.prevIndex % move.cols) - 1;
}

function rowEnd(move: BrnCompositeGridMove): number {
	return move.prevIndex + (move.cols - (move.prevIndex % move.cols));
}

function horizontal(move: BrnCompositeGridMove, forward: boolean): BrnCompositeGridOutcome {
	const { cols, prevIndex } = move;
	const row = rowOf(prevIndex, cols);
	const atEdge = forward ? prevIndex % cols === cols - 1 : prevIndex % cols === 0;
	const wrapFrom = forward ? rowStart(move) : rowEnd(move);
	const stepped = atEdge ? prevIndex : seek(move, prevIndex, !forward, 1);
	const leftRow = atEdge || rowOf(stepped, cols) !== row;
	const next = move.loopFocus && leftRow ? looped(move, seek(move, wrapFrom, !forward, 1)) : stepped;
	if (typeof next !== 'number') return next;
	return rowOf(next, cols) === row ? next : prevIndex;
}

function recovered(move: BrnCompositeGridMove, next: number, backward: boolean): BrnCompositeGridOutcome {
	if (!outside(move, next)) return next;
	const lastRow = rowOf(move.maxIndex, move.cols) === rowOf(move.prevIndex, move.cols);
	if (!move.loopFocus || !lastRow) return move.prevIndex;
	return looped(move, backward ? move.maxIndex : seek(move, rowStart(move), false, 1));
}

export function brnCompositeGridCell(move: BrnCompositeGridMove): BrnCompositeGridOutcome {
	const forwardKey: BrnCompositeKey = move.rtl ? 'ArrowLeft' : 'ArrowRight';
	const backwardKey: BrnCompositeKey = move.rtl ? 'ArrowRight' : 'ArrowLeft';
	const up = move.key === 'ArrowUp';
	const moved = up || move.key === 'ArrowDown' ? vertical(move, up) : move.prevIndex;
	if (typeof moved !== 'number') return moved;
	const afterVertical = outside(move, moved) ? move.prevIndex : moved;
	if (!move.both) return afterVertical;
	const forward = move.key === forwardKey;
	const backward = move.key === backwardKey;
	const afterHorizontal = forward || backward ? horizontal(move, forward) : afterVertical;
	return typeof afterHorizontal === 'number' ? recovered(move, afterHorizontal, backward) : afterHorizontal;
}

import {
	brnCompositeCellMap,
	type BrnCompositeCorner,
	brnCompositeCornerCell,
	brnCompositeGridCell,
	brnCompositeUnitSizes,
} from './brn-composite-grid';
import {
	brnCompositeBlocked,
	brnCompositeMaxIndex,
	brnCompositeMinIndex,
	brnCompositeNextEnabled,
	brnCompositeOutOfBounds,
	type BrnCompositeView,
} from './brn-composite-list';
import type {
	BrnCompositeCaret,
	BrnCompositeContext,
	BrnCompositeGrid,
	BrnCompositeKey,
	BrnCompositeModifierKey,
} from './brn-composite-model';

export interface BrnCompositeKeyPress {
	readonly key: BrnCompositeKey;
	readonly modifiers: readonly BrnCompositeModifierKey[];
	readonly caret: BrnCompositeCaret;
}

export type BrnCompositeKeyOutcome =
	{ readonly kind: 'ignored' } | { readonly kind: 'moved'; readonly index: number; readonly preventDefault: boolean };

interface Axis {
	readonly forward: boolean;
	readonly backward: boolean;
	readonly forwardKey: BrnCompositeKey;
	readonly backwardKey: BrnCompositeKey;
}

const IGNORED: BrnCompositeKeyOutcome = { kind: 'ignored' };

function axisOf(key: BrnCompositeKey, context: BrnCompositeContext): Axis {
	const rtl = context.direction === 'rtl';
	const horizontalForward: BrnCompositeKey = rtl ? 'ArrowLeft' : 'ArrowRight';
	const horizontalBackward: BrnCompositeKey = rtl ? 'ArrowRight' : 'ArrowLeft';
	const vertical = context.orientation === 'vertical';
	return {
		forward:
			(context.orientation !== 'vertical' && key === horizontalForward) ||
			(context.orientation !== 'horizontal' && key === 'ArrowDown'),
		backward:
			(context.orientation !== 'vertical' && key === horizontalBackward) ||
			(context.orientation !== 'horizontal' && key === 'ArrowUp'),
		forwardKey: vertical ? 'ArrowDown' : horizontalForward,
		backwardKey: vertical ? 'ArrowUp' : horizontalBackward,
	};
}

function keptByField(press: BrnCompositeKeyPress, axis: Axis): boolean {
	const caret = press.caret;
	switch (caret.kind) {
		case 'none': {
			return false;
		}
		case 'field': {
			if (caret.start === null || press.modifiers.includes('Shift') || caret.start !== caret.end) return true;
			if (press.key !== axis.backwardKey && caret.start < caret.length) return true;
			return press.key !== axis.forwardKey && caret.start > 0;
		}
	}
}

function cornerFor(key: BrnCompositeKey, rtl: boolean): BrnCompositeCorner {
	if (key === 'ArrowDown') return 'bottom-start';
	return key === (rtl ? 'ArrowLeft' : 'ArrowRight') ? 'top-end' : 'top-start';
}

function gridIndex<Item>(
	view: BrnCompositeView<Item>,
	index: number,
	key: BrnCompositeKey,
	grid: BrnCompositeGrid,
	context: BrnCompositeContext,
): number {
	const rtl = context.direction === 'rtl';
	const sizes = grid.itemSizes ?? brnCompositeUnitSizes(view.slots.length);
	const cellMap = brnCompositeCellMap(sizes, grid.cols, grid.dense);
	const blocked = cellMap.map((item) => item === null || brnCompositeBlocked(view, item));
	const from = index > brnCompositeMaxIndex(view) ? brnCompositeMinIndex(view) : index;
	const cell = brnCompositeGridCell({
		key,
		both: context.orientation === 'both',
		loopFocus: context.loopFocus,
		rtl,
		cols: grid.cols,
		blocked,
		minIndex: blocked.indexOf(false),
		maxIndex: blocked.lastIndexOf(false),
		prevIndex: brnCompositeCornerCell(from, sizes, cellMap, grid.cols, cornerFor(key, rtl)),
		loop: (previousIndex, nextIndex) => context.loopTarget?.({ key, previousIndex, nextIndex }) ?? nextIndex,
	});
	return cellMap[cell] ?? index;
}

function linearIndex<Item>(
	view: BrnCompositeView<Item>,
	index: number,
	key: BrnCompositeKey,
	forward: boolean,
	context: BrnCompositeContext,
): number {
	const edge = forward ? brnCompositeMaxIndex(view) : brnCompositeMinIndex(view);
	if (!context.loopFocus || index !== edge) return brnCompositeNextEnabled(view, index, !forward);
	const nextIndex = forward ? brnCompositeMinIndex(view) : brnCompositeMaxIndex(view);
	return context.loopTarget?.({ key, previousIndex: index, nextIndex }) ?? nextIndex;
}

function homeOrEnd<Item>(view: BrnCompositeView<Item>, key: BrnCompositeKey, moved: number): number {
	if (key === 'Home') return brnCompositeMinIndex(view);
	return key === 'End' ? brnCompositeMaxIndex(view) : moved;
}

export function brnCompositeKeyOutcome<Item>(
	view: BrnCompositeView<Item>,
	index: number,
	press: BrnCompositeKeyPress,
	context: BrnCompositeContext,
): BrnCompositeKeyOutcome {
	const edgeKey = press.key === 'Home' || press.key === 'End';
	if (context.disabled || (edgeKey && !context.enableHomeAndEndKeys)) return IGNORED;
	if (press.modifiers.some((modifier) => !context.modifierKeys.includes(modifier))) return IGNORED;
	const axis = axisOf(press.key, context);
	if (keptByField(press, axis)) return IGNORED;
	const inGrid = context.grid === null ? index : gridIndex(view, index, press.key, context.grid, context);
	const placed = homeOrEnd(view, press.key, inGrid);
	const stepped = axis.forward || axis.backward;
	const next = placed === index && stepped ? linearIndex(view, index, press.key, axis.forward, context) : placed;
	if (next === index || brnCompositeOutOfBounds(view.slots, next)) return IGNORED;
	return { kind: 'moved', index: next, preventDefault: context.grid !== null || edgeKey || stepped };
}

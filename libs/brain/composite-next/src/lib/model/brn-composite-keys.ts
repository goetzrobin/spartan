import {
	brnCompositeCellMap,
	type BrnCompositeCorner,
	brnCompositeCornerCell,
	brnCompositeGridCell,
	type BrnCompositeGridLoop,
	type BrnCompositeGridOutcome,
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
	BrnCompositeContext,
	BrnCompositeGrid,
	BrnCompositeKey,
	BrnCompositeKeyPress,
	BrnCompositeLoop,
	BrnCompositeLoopAnswer,
} from './brn-composite-model';

export type BrnCompositeKeyOutcome =
	| { readonly kind: 'ignored' }
	| { readonly kind: 'moved'; readonly index: number; readonly preventDefault: boolean }
	| { readonly kind: 'asks'; readonly loop: BrnCompositeLoop };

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

function answering(
	key: BrnCompositeKey,
	context: BrnCompositeContext,
	answers: readonly BrnCompositeLoopAnswer[],
): BrnCompositeGridLoop {
	if (!context.asksLoopTarget) return (_previousIndex, nextIndex) => nextIndex;
	return (previousIndex, nextIndex) =>
		answers.find(
			(answer) =>
				answer.loop.key === key && answer.loop.previousIndex === previousIndex && answer.loop.nextIndex === nextIndex,
		)?.index ?? null;
}

function gridIndex<Item>(
	view: BrnCompositeView<Item>,
	index: number,
	key: BrnCompositeKey,
	grid: BrnCompositeGrid,
	context: BrnCompositeContext,
	loop: BrnCompositeGridLoop,
): BrnCompositeGridOutcome {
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
		loop,
	});
	return typeof cell === 'number' ? (cellMap[cell] ?? index) : cell;
}

function linearIndex<Item>(
	view: BrnCompositeView<Item>,
	index: number,
	forward: boolean,
	context: BrnCompositeContext,
	loop: BrnCompositeGridLoop,
): BrnCompositeGridOutcome {
	const edge = forward ? brnCompositeMaxIndex(view) : brnCompositeMinIndex(view);
	if (!context.loopFocus || index !== edge) return brnCompositeNextEnabled(view, index, !forward);
	const nextIndex = forward ? brnCompositeMinIndex(view) : brnCompositeMaxIndex(view);
	if (brnCompositeOutOfBounds(view.slots, nextIndex)) return nextIndex;
	return loop(index, nextIndex) ?? { kind: 'ask', previousIndex: index, nextIndex };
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
	answers: readonly BrnCompositeLoopAnswer[] = [],
): BrnCompositeKeyOutcome {
	const edgeKey = press.key === 'Home' || press.key === 'End';
	if (context.disabled || (edgeKey && !context.enableHomeAndEndKeys)) return IGNORED;
	if (press.modifiers.some((modifier) => !context.modifierKeys.includes(modifier))) return IGNORED;
	const axis = axisOf(press.key, context);
	if (keptByField(press, axis)) return IGNORED;
	const loop = answering(press.key, context, answers);
	const asks = (ask: { readonly previousIndex: number; readonly nextIndex: number }): BrnCompositeKeyOutcome => ({
		kind: 'asks',
		loop: { key: press.key, previousIndex: ask.previousIndex, nextIndex: ask.nextIndex },
	});
	const inGrid = context.grid === null ? index : gridIndex(view, index, press.key, context.grid, context, loop);
	if (typeof inGrid !== 'number') return asks(inGrid);
	const placed = homeOrEnd(view, press.key, inGrid);
	const stepped = axis.forward || axis.backward;
	const next = placed === index && stepped ? linearIndex(view, index, axis.forward, context, loop) : placed;
	if (typeof next !== 'number') return asks(next);
	if (next === index || brnCompositeOutOfBounds(view.slots, next)) return IGNORED;
	return { kind: 'moved', index: next, preventDefault: context.grid !== null || edgeKey || stepped };
}

import type { BrnPointerType, BrnPx } from '@spartan-ng/brain/core';
import {
	BRN_SELECT_HANDLED,
	BRN_SELECT_NOT_HANDLED,
	type BrnSelectClick,
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectGuard,
	type BrnSelectOpen,
	type BrnSelectReleaseTarget,
	type BrnSelectStep,
	brnSelectUnchanged,
} from './brn-select-model';
import { BRN_SELECT_NO_PX, brnSelectAddedPx } from './brn-select-scroll';
import { brnSelectCommit, brnSelectIsSelected } from './brn-select-selection';

export const BRN_SELECT_GUARDED: BrnSelectGuard = { selected: false, unselected: false };
export const BRN_SELECT_UNGUARDED: BrnSelectGuard = { selected: true, unselected: true };

type Open<Key, Value> = BrnSelectOpen<Key, Value>;

function entryOf<Key, Value>(state: Open<Key, Value>, key: Key): BrnSelectEntry<Key, Value> | null {
	return state.entries.find((entry) => entry.key === key) ?? null;
}

export function brnSelectDragPassed(dragPx: BrnPx, thresholdPx: BrnPx): boolean {
	return dragPx ** 2 >= thresholdPx ** 2;
}

export function brnSelectClickCommits<Key, Value>(
	state: Open<Key, Value>,
	key: Key,
	click: BrnSelectClick,
	context: BrnSelectContext<Value>,
): boolean {
	switch (click.kind) {
		case 'key': {
			const typing = state.typeahead !== null && context.typeahead.typing(state.typeahead, click.at);
			return !(click.key === ' ' && typing);
		}
		case 'virtual': {
			return context.filterable || click.pointerData || click.highlighted;
		}
		case 'pointer': {
			return click.pointerType === 'touch' || context.filterable || state.pressed === key;
		}
	}
}

export function brnSelectItemPointerDown<Key, Value>(state: Open<Key, Value>, key: Key): BrnSelectStep<Key, Value> {
	return brnSelectUnchanged({ ...state, pressed: key, dragPx: BRN_SELECT_NO_PX });
}

export function brnSelectItemDragged<Key, Value>(
	state: Open<Key, Value>,
	dy: BrnPx,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	const dragPx = brnSelectAddedPx(state.dragPx, dy);
	const unselected = state.guard.unselected || brnSelectDragPassed(dragPx, context.dragThresholdPx);
	return brnSelectUnchanged({ ...state, dragPx, guard: { ...state.guard, unselected } });
}

export function brnSelectItemClicked<Key, Value>(
	state: Open<Key, Value>,
	key: Key,
	click: BrnSelectClick,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	const entry = entryOf(state, key);
	const settled: Open<Key, Value> = { ...state, pressed: null };
	if (entry === null || entry.disabled) return brnSelectUnchanged(settled);
	if (!brnSelectClickCommits(state, key, click, context)) {
		return {
			...brnSelectUnchanged(settled),
			result: click.kind === 'key' ? BRN_SELECT_HANDLED : BRN_SELECT_NOT_HANDLED,
		};
	}
	return { state: settled, commands: brnSelectCommit(settled, entry, context), result: BRN_SELECT_HANDLED };
}

export function brnSelectItemReleased<Key, Value>(
	state: Open<Key, Value>,
	key: Key,
	pointerType: BrnPointerType,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	const entry = entryOf(state, key);
	const rested: Open<Key, Value> = { ...state, dragPx: BRN_SELECT_NO_PX };
	if (entry === null || entry.disabled || pointerType === 'touch' || state.pressed === key) {
		return brnSelectUnchanged(rested);
	}
	const selected = brnSelectIsSelected(state.value, entry.value, context);
	if (!(selected ? state.guard.selected : state.guard.unselected)) return brnSelectUnchanged(rested);
	const focus: readonly BrnSelectCommand<Key, Value>[] = context.filterable ? [] : [{ type: 'focus-item', key }];
	return {
		state: rested,
		commands: [...focus, ...brnSelectCommit(rested, entry, context)],
		result: BRN_SELECT_HANDLED,
	};
}

export function brnSelectPressReleased<Key, Value>(
	state: Open<Key, Value>,
	over: BrnSelectReleaseTarget,
): BrnSelectStep<Key, Value> {
	switch (state.press) {
		case 'released': {
			return brnSelectUnchanged(state);
		}
		case 'held': {
			const released: Open<Key, Value> = { ...state, press: 'released' };
			return over === 'elsewhere'
				? { ...brnSelectUnchanged(released), commands: [{ type: 'request-close', reason: 'cancel-open' }] }
				: brnSelectUnchanged(released);
		}
	}
}

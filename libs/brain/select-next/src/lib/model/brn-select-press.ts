import type { BrnPx } from '@spartan-ng/brain/core';
import { brnSelectEchoEnded, brnSelectEchoedKey } from './brn-select-activation';
import { brnSelectEntryDisabled, brnSelectHighlightedKey } from './brn-select-derived';
import {
	type BrnSelectClick,
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectEvent,
	type BrnSelectGuard,
	type BrnSelectOpen,
	type BrnSelectRequest,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { BRN_SELECT_NO_PX, brnSelectAddedPx } from './brn-select-scroll';
import { brnSelectCommit, brnSelectCommitCloses, brnSelectIsSelected } from './brn-select-selection';

export const BRN_SELECT_GUARDED: BrnSelectGuard = 'guarded';
export const BRN_SELECT_UNGUARDED: BrnSelectGuard = 'unguarded';

export function brnSelectGuardAllows(guard: BrnSelectGuard, selected: boolean): boolean {
	switch (guard) {
		case 'guarded': {
			return false;
		}
		case 'dragged': {
			return !selected;
		}
		case 'unguarded': {
			return true;
		}
	}
}

function draggedGuard(guard: BrnSelectGuard, passed: boolean): BrnSelectGuard {
	switch (guard) {
		case 'guarded': {
			return passed ? 'dragged' : guard;
		}
		case 'dragged':
		case 'unguarded': {
			return guard;
		}
	}
}

type Open<Key, Value, List> = BrnSelectOpen<Key, Value, List>;

function entryOf<Key, Value, List>(state: Open<Key, Value, List>, key: Key): BrnSelectEntry<Key, Value> | null {
	return state.entries.find((entry) => entry.key === key) ?? null;
}

export function brnSelectDragPassed(dragPx: BrnPx, thresholdPx: BrnPx): boolean {
	return dragPx ** 2 >= thresholdPx ** 2;
}

export function brnSelectClickCommits<Key, Value, List>(
	state: Open<Key, Value, List>,
	key: Key,
	click: BrnSelectClick,
	context: BrnSelectContext<Value>,
): boolean {
	switch (click.kind) {
		case 'virtual': {
			return context.filterable || click.pointerData || brnSelectHighlightedKey(state) === key;
		}
		case 'pointer': {
			return click.pointerType === 'touch' || context.filterable || state.pressed === key;
		}
	}
}

export function brnSelectItemPointerDown<Key, Value, List, Cause>(
	state: Open<Key, Value, List>,
	event: Extract<BrnSelectEvent<Key, Value, List, Cause>, { readonly type: 'item-pointer-down' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	const entry = entryOf(state, event.key);
	if (entry === null || brnSelectEntryDisabled(entry, context)) return brnSelectIgnored(state);
	return brnSelectStepped({
		...state,
		pressed: event.key,
		itemPointer: event.pointerType,
		dragPx: BRN_SELECT_NO_PX,
	});
}

export function brnSelectItemDragged<Key, Value, List, Cause>(
	state: Open<Key, Value, List>,
	dy: BrnPx,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	const dragPx = brnSelectAddedPx(state.dragPx, dy);
	const guard = draggedGuard(state.guard, brnSelectDragPassed(dragPx, context.dragThresholdPx));
	return brnSelectStepped({ ...state, dragPx, guard });
}

function committed<Key, Value, List>(
	state: Open<Key, Value, List>,
	context: BrnSelectContext<Value>,
): BrnSelectRequest {
	return brnSelectCommitCloses(state, context) ? 'close' : 'none';
}

export function brnSelectItemClicked<Key, Value, List, Cause>(
	state: Open<Key, Value, List>,
	event: Extract<BrnSelectEvent<Key, Value, List, Cause>, { readonly type: 'item-clicked' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	const entry = entryOf(state, event.key);
	const settled: Open<Key, Value, List> = { ...state, pressed: null };
	if (entry === null || brnSelectEntryDisabled(entry, context)) return brnSelectStepped(settled);
	if (event.click.kind === 'virtual' && brnSelectEchoedKey(state.activation) === event.key) {
		return brnSelectStepped({ ...settled, activation: brnSelectEchoEnded(state.activation) }, [], true);
	}
	if (!brnSelectClickCommits(state, event.key, event.click, context)) return brnSelectStepped(settled);
	return brnSelectStepped(
		settled,
		brnSelectCommit(settled, entry, event.cause, context),
		true,
		committed(settled, context),
	);
}

export function brnSelectItemReleased<Key, Value, List, Cause>(
	state: Open<Key, Value, List>,
	event: Extract<BrnSelectEvent<Key, Value, List, Cause>, { readonly type: 'item-released' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	const { key } = event;
	const entry = entryOf(state, key);
	const rested: Open<Key, Value, List> = { ...state, dragPx: BRN_SELECT_NO_PX };
	const inert = entry === null || brnSelectEntryDisabled(entry, context) || state.itemPointer === 'touch';
	if (entry === null || inert || state.pressed === key) {
		return brnSelectStepped(rested);
	}
	const selected = brnSelectIsSelected(state.value, entry.value, context);
	if (!brnSelectGuardAllows(state.guard, selected)) return brnSelectStepped(rested);
	const focus: readonly BrnSelectCommand<Key, Value, List, Cause>[] = context.filterable
		? []
		: [{ type: 'focus-item', key, preventScroll: true }];
	return brnSelectStepped(
		rested,
		[...focus, ...brnSelectCommit(rested, entry, event.cause, context)],
		true,
		committed(rested, context),
	);
}

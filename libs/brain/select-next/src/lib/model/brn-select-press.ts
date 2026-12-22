import type { BrnPx } from '@spartan-ng/brain/core';
import { brnSelectEchoEnded, brnSelectEchoedKey } from './brn-select-activation';
import { brnSelectEntryDisabled, brnSelectHighlightedKey } from './brn-select-derived';
import {
	type BrnSelectClick,
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectEvent,
	type BrnSelectGesture,
	type BrnSelectOpen,
	type BrnSelectReleaseGuard,
	type BrnSelectRequest,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { BRN_SELECT_NO_PX, brnSelectAddedPx } from './brn-select-scroll';
import { brnSelectCommit, brnSelectCommitCloses, brnSelectIsSelected } from './brn-select-selection';

export const BRN_SELECT_UNGUARDED: BrnSelectReleaseGuard = { kind: 'unguarded' };

export const BRN_SELECT_GESTURE_AT_OPEN: BrnSelectGesture<never> = {
	kind: 'idle',
	pointerType: 'mouse',
	guard: { kind: 'guarded', dragPx: BRN_SELECT_NO_PX },
};

export function brnSelectGuardAllows(guard: BrnSelectReleaseGuard, selected: boolean): boolean {
	switch (guard.kind) {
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

export function brnSelectClickableKey<Key>(gesture: BrnSelectGesture<Key>): Key | null {
	switch (gesture.kind) {
		case 'idle': {
			return null;
		}
		case 'pressing':
		case 'awaiting-click': {
			return gesture.key;
		}
	}
}

export function brnSelectPressedKey<Key>(gesture: BrnSelectGesture<Key>): Key | null {
	switch (gesture.kind) {
		case 'idle':
		case 'awaiting-click': {
			return null;
		}
		case 'pressing': {
			return gesture.key;
		}
	}
}

function dragged(guard: BrnSelectReleaseGuard, dy: BrnPx, thresholdPx: BrnPx): BrnSelectReleaseGuard {
	switch (guard.kind) {
		case 'guarded': {
			const dragPx = brnSelectAddedPx(guard.dragPx, dy);
			return brnSelectDragPassed(dragPx, thresholdPx) ? { kind: 'dragged' } : { kind: 'guarded', dragPx };
		}
		case 'dragged':
		case 'unguarded': {
			return guard;
		}
	}
}

function rested(guard: BrnSelectReleaseGuard): BrnSelectReleaseGuard {
	switch (guard.kind) {
		case 'guarded': {
			return { kind: 'guarded', dragPx: BRN_SELECT_NO_PX };
		}
		case 'dragged':
		case 'unguarded': {
			return guard;
		}
	}
}

type Open<Key, Value, List, Mark, Part> = BrnSelectOpen<Key, Value, List, Mark, Part>;

function entryOf<Key, Value, List, Mark, Part>(
	state: Open<Key, Value, List, Mark, Part>,
	key: Key,
): BrnSelectEntry<Key, Value> | null {
	return state.entries.find((entry) => entry.key === key) ?? null;
}

export function brnSelectDragPassed(dragPx: BrnPx, thresholdPx: BrnPx): boolean {
	return dragPx ** 2 >= thresholdPx ** 2;
}

export function brnSelectClickCommits<Key, Value, List, Mark, Part>(
	state: Open<Key, Value, List, Mark, Part>,
	key: Key,
	click: BrnSelectClick,
	context: BrnSelectContext<Value>,
): boolean {
	switch (click.kind) {
		case 'virtual': {
			return context.filterable || click.pointerData || brnSelectHighlightedKey(state) === key;
		}
		case 'pointer': {
			return click.pointerType === 'touch' || context.filterable || brnSelectClickableKey(state.gesture) === key;
		}
	}
}

export function brnSelectItemPointerDown<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	event: Extract<BrnSelectEvent<Key, Value, List, Mark, Part, Cause>, { readonly type: 'item-pointer-down' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const entry = entryOf(state, event.key);
	if (entry === null || brnSelectEntryDisabled(entry, context)) return brnSelectIgnored(state);
	const gesture: BrnSelectGesture<Key> = {
		kind: 'pressing',
		key: event.key,
		pointerType: event.pointerType,
		guard: rested(state.gesture.guard),
	};
	return brnSelectStepped({ ...state, gesture });
}

export function brnSelectItemDragged<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	dy: BrnPx,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const guard = dragged(state.gesture.guard, dy, context.dragThresholdPx);
	return brnSelectStepped({ ...state, gesture: { ...state.gesture, guard } });
}

function committed<Key, Value, List, Mark, Part>(
	state: Open<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectRequest {
	return brnSelectCommitCloses(state, context) ? 'close' : 'none';
}

export function brnSelectItemClicked<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	event: Extract<BrnSelectEvent<Key, Value, List, Mark, Part, Cause>, { readonly type: 'item-clicked' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const entry = entryOf(state, event.key);
	const { pointerType, guard } = state.gesture;
	const settled: Open<Key, Value, List, Mark, Part> = { ...state, gesture: { kind: 'idle', pointerType, guard } };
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

export function brnSelectItemReleased<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	event: Extract<BrnSelectEvent<Key, Value, List, Mark, Part, Cause>, { readonly type: 'item-released' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const { key } = event;
	const entry = entryOf(state, key);
	const { gesture } = state;
	const still: Open<Key, Value, List, Mark, Part> = { ...state, gesture: { ...gesture, guard: rested(gesture.guard) } };
	const inert = entry === null || brnSelectEntryDisabled(entry, context) || gesture.pointerType === 'touch';
	if (entry === null || inert || brnSelectPressedKey(gesture) === key) {
		return brnSelectStepped(still);
	}
	const selected = brnSelectIsSelected(state.value, entry.value, context);
	if (!brnSelectGuardAllows(gesture.guard, selected)) return brnSelectStepped(still);
	const focus: readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[] = context.filterable
		? []
		: [{ type: 'focus-item', key, preventScroll: true }];
	const { pointerType, guard } = still.gesture;
	const click = pointerType === 'pen' ? 'pen-click' : 'mouse-click';
	return brnSelectStepped(
		{ ...still, gesture: { kind: 'awaiting-click', key, pointerType, guard } },
		focus,
		true,
		click,
	);
}

import {
	type BrnSelectAlignment,
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectOpenMethod,
	type BrnSelectStep,
	brnSelectUnchanged,
} from './brn-select-model';
import { BRN_SELECT_GUARDED } from './brn-select-press';
import { BRN_SELECT_NO_ARROWS, BRN_SELECT_NO_PX } from './brn-select-scroll';
import { brnSelectFirstSelected } from './brn-select-selection';
import { brnSelectTypeaheadSettled } from './brn-select-typing';

type Live<Key, Value> = BrnSelectLive<Key, Value>;
type Open<Key, Value> = BrnSelectOpen<Key, Value>;
type Commands<Key, Value> = readonly BrnSelectCommand<Key, Value>[];

function withCommands<Key, Value>(state: Live<Key, Value>, commands: Commands<Key, Value>): BrnSelectStep<Key, Value> {
	return { ...brnSelectUnchanged(state), commands };
}

function alignmentOf<Value>(method: BrnSelectOpenMethod | null, context: BrnSelectContext<Value>): BrnSelectAlignment {
	return context.alignItemWithTrigger && !context.filterable && method !== 'touch' ? 'item' : 'trigger';
}

export function brnSelectOpened<Key, Value>(
	state: Live<Key, Value>,
	event: Extract<BrnSelectEvent<Key, Value>, { readonly type: 'popup-opened' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	switch (state.kind) {
		case 'open': {
			return brnSelectUnchanged(state);
		}
		case 'closed':
		case 'closing': {
			const open: Open<Key, Value> = {
				kind: 'open',
				entries: state.entries,
				value: state.value,
				initial: state.initial,
				anchor: state.anchor,
				typeahead: null,
				itemsWanted: true,
				method: event.method,
				press: event.pressed ? 'held' : 'released',
				guard: BRN_SELECT_GUARDED,
				dragPx: BRN_SELECT_NO_PX,
				pressed: null,
				alignment: alignmentOf(event.method, context),
				arrows: BRN_SELECT_NO_ARROWS,
				autoScroll: null,
			};
			return withCommands(open, [{ type: 'start-timer', timer: 'selection-guard', ms: context.selectionGuardMs }]);
		}
	}
}

export function brnSelectTimersStopped<Key, Value>(state: Live<Key, Value>): Commands<Key, Value> {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return [];
		}
		case 'open': {
			const guard: Commands<Key, Value> = [{ type: 'cancel-timer', timer: 'selection-guard' }];
			return state.autoScroll === null ? guard : [...guard, { type: 'cancel-timer', timer: 'scroll-tick' }];
		}
	}
}

export function brnSelectClosed<Key, Value>(
	state: Open<Key, Value>,
	event: Extract<BrnSelectEvent<Key, Value>, { readonly type: 'popup-closed' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	const closing: Live<Key, Value> = {
		kind: 'closing',
		entries: state.entries,
		value: state.value,
		initial: state.initial,
		anchor: brnSelectFirstSelected(state.entries, state.value, context),
		typeahead: state.typeahead,
		itemsWanted: state.itemsWanted,
		method: state.method,
		arrows: state.arrows,
	};
	const touched: Commands<Key, Value> = event.cause === 'other' ? [] : [{ type: 'mark-touched' }];
	return withCommands(brnSelectTypeaheadSettled(state, closing), [...brnSelectTimersStopped(state), ...touched]);
}

export function brnSelectHidden<Key, Value>(state: Live<Key, Value>): BrnSelectStep<Key, Value> {
	switch (state.kind) {
		case 'closed':
		case 'open': {
			return brnSelectUnchanged(state);
		}
		case 'closing': {
			return brnSelectUnchanged({
				kind: 'closed',
				entries: state.entries,
				value: state.value,
				initial: state.initial,
				anchor: state.anchor,
				typeahead: state.typeahead,
				itemsWanted: state.itemsWanted,
			});
		}
	}
}

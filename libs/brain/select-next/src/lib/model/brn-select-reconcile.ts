import type { BrnFormControlValueSource } from '@spartan-ng/brain/form-control-next';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectLive,
	type BrnSelectReconcile,
	type BrnSelectStep,
	type BrnSelectedValue,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import type { BrnSelectInitial } from './brn-select-phase';
import { brnSelectOrphanRepair } from './brn-select-selection';

export type BrnSelectListChange = 'element' | 'value';

export interface BrnSelectReconcileMark<Key, Value, List, Mark, Part, Cause> {
	readonly reconcile: BrnSelectReconcile;
	readonly commands: readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[];
}

export function brnSelectReconcileMarked<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	change: BrnSelectListChange,
): BrnSelectReconcileMark<Key, Value, List, Mark, Part, Cause> {
	switch (change) {
		case 'value': {
			return { reconcile: state.reconcile, commands: [] };
		}
		case 'element': {
			return pending(state);
		}
	}
}

function pending<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
): BrnSelectReconcileMark<Key, Value, List, Mark, Part, Cause> {
	switch (state.reconcile.kind) {
		case 'idle': {
			const from = state.entries.length === 0 ? 'empty' : 'items';
			return { reconcile: { kind: 'pending', from }, commands: [{ type: 'reconcile-items' }] };
		}
		case 'pending': {
			return { reconcile: state.reconcile, commands: [] };
		}
	}
}

export function brnSelectCreated<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.initial.kind) {
		case 'unknown': {
			return brnSelectStepped(state, [{ type: 'capture-initial' }]);
		}
		case 'captured':
		case 'written':
		case 'known': {
			return brnSelectIgnored(state);
		}
	}
}

export function brnSelectInitialised<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.initial.kind) {
		case 'unknown': {
			return withInitial(state, { kind: 'captured', value: singleOf(state.value) });
		}
		case 'captured':
		case 'written':
		case 'known': {
			return brnSelectIgnored(state);
		}
	}
}

export function brnSelectFormWritten<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	value: BrnSelectedValue<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.initial.kind) {
		case 'unknown':
		case 'captured':
		case 'written': {
			return withInitial(state, { kind: 'written', value: singleOf(value) });
		}
		case 'known': {
			return brnSelectIgnored(state);
		}
	}
}

export function brnSelectInitialAfterValue<Value>(
	initial: BrnSelectInitial<Value>,
	before: BrnSelectedValue<Value>,
	after: BrnSelectedValue<Value>,
	source: BrnFormControlValueSource,
): BrnSelectInitial<Value> {
	switch (source) {
		case 'proposed': {
			return frozen(initial, before);
		}
		case 'written': {
			return rewritten(initial, after);
		}
	}
}

function rewritten<Value>(initial: BrnSelectInitial<Value>, after: BrnSelectedValue<Value>): BrnSelectInitial<Value> {
	switch (initial.kind) {
		case 'written': {
			return { kind: 'written', value: singleOf(after) };
		}
		case 'unknown':
		case 'captured':
		case 'known': {
			return initial;
		}
	}
}

function frozen<Value>(initial: BrnSelectInitial<Value>, before: BrnSelectedValue<Value>): BrnSelectInitial<Value> {
	switch (initial.kind) {
		case 'unknown': {
			return { kind: 'known', value: singleOf(before) };
		}
		case 'captured':
		case 'written': {
			return { kind: 'known', value: initial.value };
		}
		case 'known': {
			return initial;
		}
	}
}

function singleOf<Value>(value: BrnSelectedValue<Value>): Value | null {
	return value.kind === 'single' ? value.value : null;
}

function withInitial<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	initial: BrnSelectInitial<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'closing':
		case 'open': {
			return brnSelectStepped({ ...state, initial });
		}
	}
}

export function brnSelectItemsSettled<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.reconcile.kind) {
		case 'idle': {
			return brnSelectIgnored(state);
		}
		case 'pending': {
			const repair =
				state.reconcile.from === 'empty'
					? []
					: brnSelectOrphanRepair<Key, Value, List, Mark, Part, Cause>(state, context);
			switch (state.kind) {
				case 'closed':
				case 'closing':
				case 'open': {
					return brnSelectStepped({ ...state, reconcile: { kind: 'idle' } }, repair);
				}
			}
		}
	}
}

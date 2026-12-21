import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectLive,
	type BrnSelectReconcile,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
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

export function brnSelectInitialised<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (state.initial.kind === 'known') return brnSelectIgnored(state);
	const value = state.value.kind === 'single' ? state.value.value : null;
	switch (state.kind) {
		case 'closed':
		case 'closing':
		case 'open': {
			return brnSelectStepped({ ...state, initial: { kind: 'known', value } });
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

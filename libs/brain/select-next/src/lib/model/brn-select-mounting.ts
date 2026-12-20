import { brnSelectKeepsItemsMounted } from './brn-select-derived';
import {
	type BrnSelectClosed,
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { brnSelectAutofillMatch } from './brn-select-selection';

type Live<Key, Value, List, Mark, Part> = BrnSelectLive<Key, Value, List, Mark, Part>;
type Closed<Key, Value, List, Mark, Part> = BrnSelectClosed<Key, Value, List, Mark, Part>;
type Commands<Key, Value, List, Mark, Part, Cause> = readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[];

function keepChanged<Key, Value, List, Mark, Part, Cause>(
	before: Live<Key, Value, List, Mark, Part>,
	after: Live<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): Commands<Key, Value, List, Mark, Part, Cause> {
	const keep = brnSelectKeepsItemsMounted(after, context);
	return keep === brnSelectKeepsItemsMounted(before, context) ? [] : [{ type: 'keep-items-mounted', keep }];
}

function matched<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	text: string,
	cause: Cause | null,
	context: BrnSelectContext<Value>,
): Commands<Key, Value, List, Mark, Part, Cause> {
	const match = brnSelectAutofillMatch(state.entries, text, context);
	if (match === null || state.value.kind === 'multiple' || context.disabled || context.readOnly) return [];
	const value = { kind: 'single', value: match.value } as const;
	return [{ type: 'propose-change', value, reason: 'none', cause, toggled: null }];
}

function closedAutofilled<Key, Value, List, Mark, Part, Cause>(
	state: Closed<Key, Value, List, Mark, Part>,
	event: Extract<BrnSelectEvent<Key, Value, List, Mark, Part, Cause>, { readonly type: 'autofilled' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const wanted: Closed<Key, Value, List, Mark, Part> = { ...state, items: { kind: 'wanted' } };
	const keep = keepChanged<Key, Value, List, Mark, Part, Cause>(state, wanted, context);
	if (state.value.kind === 'multiple') return brnSelectStepped(wanted, keep);
	const waits = !context.popupMounted && brnSelectKeepsItemsMounted(wanted, context);
	if (waits) return brnSelectStepped({ ...state, items: { kind: 'mounting', autofill: event.text } }, keep);
	return brnSelectStepped(wanted, [...keep, ...matched(wanted, event.text, event.cause, context)]);
}

export function brnSelectAutofilled<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	event: Extract<BrnSelectEvent<Key, Value, List, Mark, Part, Cause>, { readonly type: 'autofilled' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (context.disabled || context.readOnly) return brnSelectIgnored(state);
	switch (state.kind) {
		case 'closed': {
			return closedAutofilled(state, event, context);
		}
		case 'open':
		case 'closing': {
			return brnSelectStepped(state, matched(state, event.text, event.cause, context));
		}
	}
}

export function brnSelectPopupMounted<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (state.kind !== 'closed' || state.items.kind !== 'mounting') return brnSelectIgnored(state);
	return brnSelectStepped(
		{ ...state, items: { kind: 'wanted' } },
		matched<Key, Value, List, Mark, Part, Cause>(state, state.items.autofill, null, context),
	);
}

export function brnSelectTriggerFocused<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (state.kind !== 'closed' || state.items.kind !== 'unwanted') return brnSelectStepped(state);
	const wanted: Closed<Key, Value, List, Mark, Part> = { ...state, items: { kind: 'wanted' } };
	return brnSelectStepped(wanted, keepChanged<Key, Value, List, Mark, Part, Cause>(state, wanted, context));
}

export function brnSelectItemsMountedInput<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const keep = brnSelectKeepsItemsMounted(state, context);
	const forgets = !keep && state.kind === 'closed' && state.items.kind === 'mounting';
	const next: Live<Key, Value, List, Mark, Part> = forgets ? { ...state, items: { kind: 'wanted' } } : state;
	return brnSelectStepped(next, [{ type: 'keep-items-mounted', keep }]);
}

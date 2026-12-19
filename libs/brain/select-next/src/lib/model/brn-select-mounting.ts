import { brnSelectClosesOnTriggerFocus, brnSelectKeepsItemsMounted } from './brn-select-derived';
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

type Live<Key, Value, List> = BrnSelectLive<Key, Value, List>;
type Closed<Key, Value, List> = BrnSelectClosed<Key, Value, List>;
type Commands<Key, Value, List, Cause> = readonly BrnSelectCommand<Key, Value, List, Cause>[];

function keepChanged<Key, Value, List, Cause>(
	before: Live<Key, Value, List>,
	after: Live<Key, Value, List>,
	context: BrnSelectContext<Value>,
): Commands<Key, Value, List, Cause> {
	const keep = brnSelectKeepsItemsMounted(after, context);
	return keep === brnSelectKeepsItemsMounted(before, context) ? [] : [{ type: 'keep-items-mounted', keep }];
}

function matched<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	text: string,
	cause: Cause | null,
	context: BrnSelectContext<Value>,
): Commands<Key, Value, List, Cause> {
	const match = brnSelectAutofillMatch(state.entries, text, context);
	if (match === null || state.value.kind === 'multiple' || context.disabled || context.readOnly) return [];
	const value = { kind: 'single', value: match.value } as const;
	return [{ type: 'propose-change', value, reason: 'none', cause, toggled: null }];
}

function closedAutofilled<Key, Value, List, Cause>(
	state: Closed<Key, Value, List>,
	event: Extract<BrnSelectEvent<Key, Value, List, Cause>, { readonly type: 'autofilled' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	const wanted: Closed<Key, Value, List> = { ...state, items: { kind: 'wanted' } };
	const keep = keepChanged<Key, Value, List, Cause>(state, wanted, context);
	if (state.value.kind === 'multiple') return brnSelectStepped(wanted, keep);
	const waits = !context.popupMounted && brnSelectKeepsItemsMounted(wanted, context);
	if (waits) return brnSelectStepped({ ...state, items: { kind: 'mounting', autofill: event.text } }, keep);
	return brnSelectStepped(wanted, [...keep, ...matched(wanted, event.text, event.cause, context)]);
}

export function brnSelectAutofilled<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	event: Extract<BrnSelectEvent<Key, Value, List, Cause>, { readonly type: 'autofilled' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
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

export function brnSelectPopupMounted<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	if (state.kind !== 'closed' || state.items.kind !== 'mounting') return brnSelectIgnored(state);
	return brnSelectStepped(
		{ ...state, items: { kind: 'wanted' } },
		matched<Key, Value, List, Cause>(state, state.items.autofill, null, context),
	);
}

export function brnSelectTriggerFocused<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	if (brnSelectClosesOnTriggerFocus(state)) return brnSelectStepped(state, [], false, 'close');
	if (state.kind !== 'closed' || state.items.kind !== 'unwanted') return brnSelectStepped(state);
	const wanted: Closed<Key, Value, List> = { ...state, items: { kind: 'wanted' } };
	return brnSelectStepped(wanted, keepChanged<Key, Value, List, Cause>(state, wanted, context));
}

export function brnSelectItemsMountedInput<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	const keep = brnSelectKeepsItemsMounted(state, context);
	const forgets = !keep && state.kind === 'closed' && state.items.kind === 'mounting';
	const next: Live<Key, Value, List> = forgets ? { ...state, items: { kind: 'wanted' } } : state;
	return brnSelectStepped(next, [{ type: 'keep-items-mounted', keep }]);
}

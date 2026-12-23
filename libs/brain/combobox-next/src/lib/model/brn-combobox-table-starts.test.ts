import { brnInitialComboboxState } from './brn-combobox-steps';
import {
	BESIDE,
	CONTEXT,
	type Cause,
	ENTRIES,
	type Event,
	IN_POPUP,
	type Key,
	type State,
	type Value,
	added,
	after,
	entry,
	given,
	listed,
	multiple,
	opened,
	single,
} from './brn-combobox-table-fixture.test';

export type Row =
	| State['kind']
	| 'open/typed'
	| 'open/picking'
	| 'open/awaiting-items'
	| 'closed/proposing'
	| 'closed/arrow-opening'
	| 'closed/in-popup'
	| 'closed/typed'
	| 'closed/multiple'
	| 'open/multiple'
	| 'open/multiple-picking'
	| 'closing/proposing'
	| 'closing/arrow-opening'
	| 'closed/list-rendered'
	| 'open/list-rendered'
	| 'closing/list-rendered'
	| 'closed/awaiting-autofill'
	| 'closed/items-rendering'
	| 'open/items-rendering'
	| 'closing/items-rendering'
	| 'open/in-popup'
	| 'open/in-popup-changed'
	| 'open/awaiting-clear'
	| 'closing/in-popup-arrow'
	| 'closing/in-popup-untouched'
	| 'closing/in-popup'
	| 'closing/in-popup-typed'
	| 'closing/in-popup-asking'
	| 'closed/autofill-unlisted';

const ARROW_DOWN: Event = {
	type: 'key-pressed',
	press: { key: 'ArrowDown', modifiers: [], composing: false, caret: { kind: 'field', start: 0, end: 0, length: 0 } },
	direction: 'ltr',
	chips: { kind: 'outside' },
	cause: 'key',
};

const LIST_RENDERED: Event = { type: 'list-rendered' };
const AUTOFILLED: Event = { type: 'hidden-input-autofilled', value: 'elderberry', cause: 'input' };
const APPLE_CHANGED: Event = { type: 'item-changed', entry: entry('a', 'Apple'), follows: () => false };
const ENTER: Event = { ...ARROW_DOWN, press: { ...ARROW_DOWN.press, key: 'Enter' } };

const open = opened(single('Banana'));
const openMultiple = opened(multiple('Banana', 'Cherry'));

const TYPED: Event = { type: 'input-edited', value: 'an', typed: true, composing: false, cause: 'input' };
const openInPopup = after(open, [IN_POPUP, TYPED]);
const closingInPopup = after(openInPopup, [{ type: 'popup-closed' }]);

export const starts: Record<Row, State> = {
	closed: listed(single('Banana')),
	'closed/proposing': after(listed(single('Banana')), [{ type: 'clear-pressed', cause: 'click' }]),
	open,
	'open/awaiting-items': after(brnInitialComboboxState<Key, Value, Cause>(single('Banana'), null, CONTEXT), [
		BESIDE,
		{ type: 'popup-opened', modality: 'pointer', by: 'program' },
	]),
	'open/picking': after(open, [ENTER]),
	'open/typed': after(open, [{ type: 'input-value-changed', value: 'an', reason: 'input-change', typed: true }]),
	'open/multiple': openMultiple,
	'open/multiple-picking': after(openMultiple, [
		{ type: 'input-value-changed', value: 'a', reason: 'input-change', typed: true },
		{ type: 'item-pressed', key: 'a', cause: 'click' },
	]),
	'closed/arrow-opening': after(listed(single(null)), [ARROW_DOWN]),
	'closed/typed': after(listed(single(null)), [TYPED], { autoHighlight: 'when-filtered' }),
	'closed/multiple': listed(multiple('Banana', 'Cherry')),
	'closed/in-popup': after(
		brnInitialComboboxState<Key, Value, Cause>(single('Banana'), null, CONTEXT),
		ENTRIES.map((item) => added(item)),
	),
	closing: after(open, [{ type: 'popup-closed' }]),
	'closing/proposing': after(open, [{ type: 'item-pressed', key: 'c', cause: 'click' }, { type: 'popup-closed' }]),
	'closing/arrow-opening': after(open, [{ type: 'popup-closed' }, ARROW_DOWN]),
	'closed/list-rendered': after(listed(single('Banana')), [LIST_RENDERED]),
	'open/list-rendered': after(open, [LIST_RENDERED]),
	'closing/list-rendered': after(open, [LIST_RENDERED, { type: 'popup-closed' }]),
	'closed/awaiting-autofill': after(listed(single('Banana')), [LIST_RENDERED, AUTOFILLED]),
	'closed/autofill-unlisted': after(listed(single('Banana')), [AUTOFILLED]),
	'closed/items-rendering': after(listed(single('Banana')), [LIST_RENDERED, AUTOFILLED, APPLE_CHANGED]),
	'open/items-rendering': after(open, [LIST_RENDERED, AUTOFILLED, APPLE_CHANGED]),
	'closing/items-rendering': after(open, [LIST_RENDERED, AUTOFILLED, APPLE_CHANGED, { type: 'popup-closed' }]),
	'open/in-popup': after(open, [IN_POPUP]),
	'open/in-popup-changed': openInPopup,
	'open/awaiting-clear': after(
		after(closingInPopup, [ARROW_DOWN]),
		[{ type: 'popup-opened', modality: 'keyboard', by: 'program' }],
		given('an'),
	),
	'closing/in-popup-arrow': after(closingInPopup, [ARROW_DOWN]),
	'closing/in-popup': closingInPopup,
	'closing/in-popup-untouched': after(open, [
		IN_POPUP,
		{ type: 'input-value-seeded', value: 'an' },
		{ type: 'popup-closed' },
	]),
	'closing/in-popup-asking': after(closingInPopup, [{ ...TYPED, value: 'ana' }]),
	'closing/in-popup-typed': after(closingInPopup, [{ ...TYPED, value: 'ana' }, { type: 'open-granted' }]),
	destroyed: { kind: 'destroyed' },
};

export function rowOf(state: State): Row {
	if (state.kind === 'open' && state.opening.kind === 'awaiting-clear') return 'open/awaiting-clear';
	if (state.kind === 'open' && state.inputPlacement === 'in-popup') {
		return state.query === 'changed' ? 'open/in-popup-changed' : 'open/in-popup';
	}
	if (state.kind === 'closing' && state.inputPlacement === 'in-popup') {
		if (state.opening !== 'none') return 'closing/in-popup-arrow';
		switch (state.text.kind) {
			case 'untouched': {
				return 'closing/in-popup-untouched';
			}
			case 'left': {
				return 'closing/in-popup';
			}
			case 'asking': {
				return 'closing/in-popup-asking';
			}
			case 'released': {
				return 'closing/in-popup-typed';
			}
		}
	}
	if (state.kind === 'open' && state.list === 'rendering') return 'open/items-rendering';
	if (state.kind === 'closing' && state.list === 'rendering') return 'closing/items-rendering';
	if (state.kind === 'closed' && state.list === 'rendering') return 'closed/items-rendering';
	if (state.kind === 'closed' && state.autofill.kind === 'awaiting') {
		return state.list === 'rendered' ? 'closed/awaiting-autofill' : 'closed/autofill-unlisted';
	}
	if (state.kind !== 'destroyed' && state.list === 'rendered') return `${state.kind}/list-rendered`;
	if (state.kind === 'open' && state.pick.kind === 'clicking') return 'open/picking';
	if (state.kind === 'open' && state.value.kind === 'multiple') {
		return state.pending.kind === 'proposed' ? 'open/multiple-picking' : 'open/multiple';
	}
	if (state.kind === 'open' && state.inputMode === 'user-query') return 'open/typed';
	if (state.kind === 'open' && state.opening.kind === 'awaiting-items') return 'open/awaiting-items';
	if (state.kind === 'closed' && state.value.kind === 'multiple') return 'closed/multiple';
	if (state.kind === 'closed' && state.inputPlacement === 'in-popup') return 'closed/in-popup';
	if (state.kind === 'closed' && state.pending.kind === 'proposed') return 'closed/proposing';
	if (state.kind === 'closed' && state.opening !== 'none') return 'closed/arrow-opening';
	if (state.kind === 'closed' && state.typing !== 'none') return 'closed/typed';
	if (state.kind === 'closing' && state.opening !== 'none') return 'closing/arrow-opening';
	if (state.kind === 'closing' && state.pending.kind === 'proposed') return 'closing/proposing';
	return state.kind;
}

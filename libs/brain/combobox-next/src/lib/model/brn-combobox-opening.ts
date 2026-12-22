import {
	BRN_COMBOBOX_HANDLED,
	BRN_COMBOBOX_OPENING_SETTLED,
	type BrnComboboxEvent,
	type BrnComboboxLive,
	type BrnComboboxStep,
	brnComboboxStepped,
} from './brn-combobox-model';

type Reopenable<Key, Value, Cause> = Extract<
	BrnComboboxLive<Key, Value, Cause>,
	{ readonly kind: 'closed' | 'closing' }
>;

function brnComboboxKeepsOpening<Key, Value, Cause>(event: BrnComboboxEvent<Key, Value, Cause>): boolean {
	switch (event.type) {
		case 'popup-opened':
		case 'input-registered':
		case 'list-rendered':
		case 'list-removed':
		case 'list-changes-rendered':
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'matching-changed':
		case 'collection-changed':
		case 'labels-changed': {
			return true;
		}
		case 'value-changed':
		case 'mode-changed':
		case 'value-settled':
		case 'input-value-changed':
		case 'input-value-seeded':
		case 'input-value-input-changed':
		case 'input-edited':
		case 'composition-ended':
		case 'key-pressed':
		case 'input-pressed':
		case 'trigger-pressed':
		case 'input-area-pressed':
		case 'trigger-key-pressed':
		case 'trigger-approached':
		case 'item-hovered':
		case 'items-left':
		case 'item-pressed':
		case 'item-link-pressed':
		case 'list-enter-pressed':
		case 'hidden-input-autofilled':
		case 'hidden-input-focused':
		case 'clear-pressed':
		case 'chip-remove-pressed':
		case 'chip-key-pressed':
		case 'popup-closed':
		case 'popup-hidden':
		case 'destroyed': {
			return false;
		}
	}
}

function endsClearWait<Key, Value, Cause>(event: BrnComboboxEvent<Key, Value, Cause>): boolean {
	switch (event.type) {
		case 'input-value-changed':
		case 'input-edited':
		case 'composition-ended':
		case 'key-pressed':
		case 'chip-key-pressed':
		case 'input-pressed':
		case 'trigger-pressed':
		case 'input-area-pressed':
		case 'trigger-key-pressed':
		case 'item-pressed':
		case 'item-link-pressed':
		case 'list-enter-pressed':
		case 'hidden-input-autofilled':
		case 'clear-pressed':
		case 'chip-remove-pressed':
		case 'value-changed':
		case 'mode-changed':
		case 'popup-closed': {
			return true;
		}
		case 'popup-opened':
		case 'input-registered':
		case 'list-rendered':
		case 'list-removed':
		case 'list-changes-rendered':
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'matching-changed':
		case 'collection-changed':
		case 'labels-changed':
		case 'value-settled':
		case 'input-value-seeded':
		case 'input-value-input-changed':
		case 'trigger-approached':
		case 'item-hovered':
		case 'items-left':
		case 'hidden-input-focused':
		case 'popup-hidden':
		case 'destroyed': {
			return false;
		}
	}
}

function asksAnotherWay<Key, Value, Cause>(event: BrnComboboxEvent<Key, Value, Cause>): boolean {
	switch (event.type) {
		case 'trigger-approached': {
			return event.by === 'mousedown';
		}
		case 'trigger-pressed':
		case 'trigger-key-pressed':
		case 'input-pressed':
		case 'input-area-pressed':
		case 'chip-key-pressed': {
			return true;
		}
		case 'popup-opened':
		case 'input-registered':
		case 'list-rendered':
		case 'list-removed':
		case 'list-changes-rendered':
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'matching-changed':
		case 'collection-changed':
		case 'labels-changed':
		case 'value-changed':
		case 'mode-changed':
		case 'value-settled':
		case 'input-value-changed':
		case 'input-value-seeded':
		case 'input-value-input-changed':
		case 'input-edited':
		case 'composition-ended':
		case 'key-pressed':
		case 'item-hovered':
		case 'items-left':
		case 'item-pressed':
		case 'item-link-pressed':
		case 'list-enter-pressed':
		case 'hidden-input-autofilled':
		case 'hidden-input-focused':
		case 'clear-pressed':
		case 'chip-remove-pressed':
		case 'popup-closed':
		case 'popup-hidden':
		case 'destroyed': {
			return false;
		}
	}
}

export function brnComboboxOpeningAnswered<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	event: BrnComboboxEvent<Key, Value, Cause>,
): BrnComboboxLive<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return state.opening.kind === 'awaiting-clear' && endsClearWait(event)
				? { ...state, opening: BRN_COMBOBOX_OPENING_SETTLED }
				: state;
		}
		case 'closed': {
			return state.opening === 'none' || brnComboboxKeepsOpening(event) ? state : { ...state, opening: 'none' };
		}
		case 'closing': {
			const opening = brnComboboxKeepsOpening(event) ? state.opening : 'none';
			const asked = asksAnotherWay(event) ? 'none' : state.asked;
			return state.opening === opening && state.asked === asked ? state : { ...state, opening, asked };
		}
	}
}

export function brnComboboxArrowOpened<Key, Value, Cause>(
	state: Reopenable<Key, Value, Cause>,
	key: 'arrow-down' | 'arrow-up',
): BrnComboboxStep<Key, Value, Cause> {
	const opening = key === 'arrow-down' ? 'first' : 'last';
	const asked: Reopenable<Key, Value, Cause> =
		state.kind === 'closing' ? { ...state, opening, asked: 'none' } : { ...state, opening };
	return brnComboboxStepped(asked, [], {
		...BRN_COMBOBOX_HANDLED,
		request: { kind: 'open', reason: 'list-navigation' },
	});
}

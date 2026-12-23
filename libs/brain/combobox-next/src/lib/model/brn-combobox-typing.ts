import type { BrnComboboxContext, BrnComboboxEvent, BrnComboboxLive, BrnComboboxTyping } from './brn-combobox-model';
import { brnComboboxKeyOf } from './brn-combobox-query';

function typed<Key, Value>(text: string, context: BrnComboboxContext<Key, Value>): BrnComboboxTyping {
	if (context.normalizeQuery(text) === '') return 'none';
	return context.autoHighlight === 'off' ? 'typed' : 'asks-highlight';
}

export function brnComboboxTypingSettled(typing: BrnComboboxTyping): BrnComboboxTyping {
	return typing === 'none' ? 'none' : 'typed';
}

function opensWithArrow(key: string): boolean {
	switch (brnComboboxKeyOf(key)) {
		case 'arrow-down':
		case 'arrow-up': {
			return true;
		}
		case 'enter':
		case 'space':
		case 'escape':
		case 'home':
		case 'end':
		case 'page-up':
		case 'page-down':
		case 'backspace':
		case 'other': {
			return false;
		}
	}
}

function typingAfter<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	event: BrnComboboxEvent<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxTyping {
	const blocked = context.disabled || context.readOnly;
	const settled = brnComboboxTypingSettled(state.typing);
	const otherOpening = blocked || state.kind === 'open' ? state.typing : settled;
	switch (event.type) {
		case 'input-edited': {
			return !blocked && event.typed && !event.composing ? typed(event.value, context) : state.typing;
		}
		case 'composition-ended': {
			return blocked ? state.typing : typed(event.value, context);
		}
		case 'input-value-changed': {
			return event.typed && event.reason === 'input-change' ? typed(event.value, context) : state.typing;
		}
		case 'auto-highlight-changed': {
			return context.autoHighlight === 'off' ? settled : state.typing;
		}
		case 'popup-opened': {
			return event.by === 'press' ? settled : state.typing;
		}
		case 'trigger-pressed': {
			return otherOpening;
		}
		case 'input-area-pressed':
		case 'input-pressed': {
			return context.openOnInputClick ? otherOpening : state.typing;
		}
		case 'key-pressed': {
			const plain = event.press.modifiers.length === 0 && !event.press.composing;
			return plain && opensWithArrow(event.press.key) ? otherOpening : state.typing;
		}
		case 'trigger-key-pressed': {
			return !event.triggerDisabled && opensWithArrow(event.key) ? otherOpening : state.typing;
		}
		case 'open-refused': {
			return state.kind === 'open' ? state.typing : settled;
		}
		case 'popup-closed': {
			return settled;
		}
		case 'popup-hidden': {
			return 'none';
		}
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'matching-changed':
		case 'labels-changed':
		case 'collection-changed':
		case 'value-changed':
		case 'mode-changed':
		case 'value-settled':
		case 'input-value-seeded':
		case 'input-value-input-changed':
		case 'chip-key-pressed':
		case 'input-registered':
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
		case 'list-rendered':
		case 'list-removed':
		case 'list-changes-rendered':
		case 'open-granted':
		case 'destroyed': {
			return state.typing;
		}
	}
}

export function brnComboboxTypingAnswered<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	event: BrnComboboxEvent<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxLive<Key, Value, Cause> {
	const typing = typingAfter(state, event, context);
	return typing === state.typing ? state : { ...state, typing };
}

import type { BrnModifierKey } from '@spartan-ng/brain/core';
import type { BrnComboboxChipsAround } from './brn-combobox-model';
import {
	type Context,
	type Event,
	added,
	describeCommand,
	describeRequest,
	describeResult,
	describeState,
	entry,
	given,
	multiple,
	single,
	step,
} from './brn-combobox-table-fixture.test';
import { type Row, starts } from './brn-combobox-table-starts.test';

interface Sent<Sending extends Event> {
	readonly event: Sending;
	readonly context: Partial<Context>;
}

function sent<Sending extends Event>(event: Sending, context: Partial<Context> = {}): Sent<Sending> {
	return { event, context };
}

function chipPressed(key: string, index = 1, count = 2): Event {
	return {
		type: 'chip-key-pressed',
		press: { index, count, key, modifiers: [], direction: 'ltr', cause: 'key' },
	};
}

function pressed(
	key: string,
	modifiers: readonly BrnModifierKey[] = [],
	composing = false,
	chips: BrnComboboxChipsAround = { kind: 'outside' },
): Event {
	return {
		type: 'key-pressed',
		press: { key, modifiers, composing, caret: { kind: 'field', start: 0, end: 0, length: 0 } },
		direction: 'ltr',
		chips,
		cause: 'key',
	};
}

export const columns = {
	'item-added': sent(added(entry('e', 'Elderberry'))),
	'item-added/first': sent(added(entry('e', 'Elderberry'), ['e', 'a', 'b', 'c', 'd'])),
	'item-changed': sent({ type: 'item-changed', entry: entry('a', 'Avocado'), follows: () => false }),
	'item-changed/unknown': sent({ type: 'item-changed', entry: entry('x', 'Xigua'), follows: () => true }),
	'item-removed': sent({ type: 'item-removed', key: 'b' }),
	'item-removed/unknown': sent({ type: 'item-removed', key: 'x' }),
	'matching-changed': sent({ type: 'matching-changed' }),
	'auto-highlight-changed': sent({ type: 'auto-highlight-changed' }),
	'auto-highlight-changed/when-filtered': sent({ type: 'auto-highlight-changed' }, { autoHighlight: 'when-filtered' }),
	'auto-highlight-changed/always': sent({ type: 'auto-highlight-changed' }, { autoHighlight: 'always' }),
	'labels-changed': sent(
		{ type: 'labels-changed', entries: [{ ...entry('b', 'Banana'), label: 'Blueberry' }] },
		{ itemToStringLabel: (value) => (value === 'Banana' ? 'Blueberry' : value) },
	),
	'collection-changed': sent(
		{ type: 'collection-changed', entries: [{ ...entry('b', 'Banana'), label: 'Blueberry' }] },
		{ collection: ['Elderberry'] },
	),
	'value-changed': sent({ type: 'value-changed', value: single('Cherry') }),
	'value-changed/echo': sent({ type: 'value-changed', value: single('Banana') }),
	'value-changed/given': sent(
		{ type: 'value-changed', value: single('Cherry') },
		{ inputValue: { kind: 'given', value: 'Banana' } },
	),
	'value-changed/other-mode': sent({ type: 'value-changed', value: multiple('Cherry') }),
	'value-changed/answer-to-clear': sent({ type: 'value-changed', value: single(null) }),
	'value-changed/answer-to-pick': sent({ type: 'value-changed', value: multiple('Banana', 'Cherry', 'Apple') }),
	'value-changed/multiple': sent({ type: 'value-changed', value: multiple('Apple', 'Banana', 'Cherry') }),
	'mode-changed': sent({ type: 'mode-changed', value: multiple('Banana') }),
	'mode-changed/single': sent({ type: 'mode-changed', value: single('Cherry') }),
	'value-settled': sent({ type: 'value-settled', taken: true }),
	'value-settled/refused': sent({ type: 'value-settled', taken: false }),
	'input-value-changed': sent({ type: 'input-value-changed', value: 'ch', reason: 'input-change', typed: true }),
	'input-value-changed/auto': sent(
		{ type: 'input-value-changed', value: 'ch', reason: 'input-change', typed: true },
		{ autoHighlight: 'when-filtered' },
	),
	'input-value-changed/cleared': sent({ type: 'input-value-changed', value: '', reason: 'input-clear', typed: false }),
	'input-value-seeded': sent({ type: 'input-value-seeded', value: 'an' }),
	'input-value-input-changed': sent({ type: 'input-value-input-changed', value: 'Ch' }),
	'input-value-input-changed/same': sent({ type: 'input-value-input-changed', value: 'Banana' }),
	'input-edited': sent({ type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' }),
	'input-edited/autofill': sent({ type: 'input-edited', value: 'ch', typed: false, composing: false, cause: 'input' }),
	'input-edited/empty': sent({ type: 'input-edited', value: '', typed: true, composing: false, cause: 'input' }),
	'input-edited/empty-no-click-open': sent(
		{ type: 'input-edited', value: '', typed: true, composing: false, cause: 'input' },
		{ openOnInputClick: false },
	),
	'input-edited/composing': sent({ type: 'input-edited', value: 'ch', typed: true, composing: true, cause: 'input' }),
	'input-edited/read-only': sent(
		{ type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' },
		{ readOnly: true },
	),
	'composition-ended': sent({ type: 'composition-ended', value: 'ch', cause: 'compositionend' }),
	'key-pressed': sent(pressed('ArrowDown')),
	'key-pressed/up': sent(pressed('ArrowUp')),
	'key-pressed/enter': sent(pressed('Enter')),
	'key-pressed/space': sent(pressed(' ')),
	'key-pressed/escape': sent(pressed('Escape')),
	'key-pressed/backspace': sent(pressed('Backspace')),
	'key-pressed/backspace-first-chip': sent(pressed('Backspace', [], false, { kind: 'inside', count: 1 })),
	'key-pressed/backspace-stale-chips': sent(pressed('Backspace', [], false, { kind: 'inside', count: 9 })),
	'key-pressed/home': sent(pressed('Home')),
	'key-pressed/end': sent(pressed('End')),
	'key-pressed/page-down': sent(pressed('PageDown')),
	'key-pressed/skip-disabled': sent(pressed('ArrowUp'), { skipDisabledItems: true }),
	'key-pressed/jump-home': sent(pressed('Home'), { jumpKeys: true }),
	'key-pressed/jump-end': sent(pressed('End'), { jumpKeys: true, skipDisabledItems: true }),
	'key-pressed/jump-page-up': sent(pressed('PageUp'), { jumpKeys: true }),
	'key-pressed/jump-page-down': sent(pressed('PageDown'), { jumpKeys: true }),
	'key-pressed/page-up': sent(pressed('PageUp')),
	'key-pressed/jump-shift-end': sent(pressed('End', ['Shift']), { jumpKeys: true }),
	'key-pressed/jump-composing': sent(pressed('End', [], true), { jumpKeys: true }),
	'key-pressed/jump-disabled': sent(pressed('End'), { jumpKeys: true, disabled: true }),
	'key-pressed/jump-read-only': sent(pressed('End'), { jumpKeys: true, readOnly: true }),
	'key-pressed/character': sent(pressed('x')),
	'key-pressed/shift-arrow': sent(pressed('ArrowDown', ['Shift'])),
	'key-pressed/composing': sent(pressed('ArrowDown', [], true)),
	'key-pressed/read-only-enter': sent(pressed('Enter'), { readOnly: true }),
	'key-pressed/read-only-arrow': sent(pressed('ArrowDown'), { readOnly: true }),
	'key-pressed/toward-chips': sent({
		type: 'key-pressed',
		press: { key: 'ArrowLeft', modifiers: [], composing: false, caret: { kind: 'field', start: 0, end: 0, length: 0 } },
		direction: 'ltr',
		chips: { kind: 'inside', count: 2 },
		cause: 'key',
	}),
	'input-registered': sent({ type: 'input-registered', placement: 'in-popup' }),
	'input-registered/given': sent({ type: 'input-registered', placement: 'in-popup' }, given('Banana')),
	'input-registered/seeded': sent({ type: 'input-registered', placement: 'in-popup' }, { inputValueSeeded: true }),
	'input-registered/beside': sent({ type: 'input-registered', placement: 'beside-trigger' }),
	'input-pressed': sent({ type: 'input-pressed', cause: 'click' }),
	'input-pressed/no-click-open': sent({ type: 'input-pressed', cause: 'click' }, { openOnInputClick: false }),
	'input-pressed/disabled': sent({ type: 'input-pressed', cause: 'click' }, { disabled: true }),
	'trigger-pressed': sent({ type: 'trigger-pressed', cause: 'click' }),
	'trigger-pressed/read-only': sent({ type: 'trigger-pressed', cause: 'click' }, { readOnly: true }),
	'input-area-pressed': sent({ type: 'input-area-pressed', cause: 'mousedown' }),
	'input-area-pressed/no-click-open': sent(
		{ type: 'input-area-pressed', cause: 'mousedown' },
		{ openOnInputClick: false },
	),
	'input-area-pressed/disabled': sent({ type: 'input-area-pressed', cause: 'mousedown' }, { disabled: true }),
	'trigger-key-pressed': sent({ type: 'trigger-key-pressed', key: 'ArrowDown', triggerDisabled: false, cause: 'key' }),
	'trigger-key-pressed/other': sent({
		type: 'trigger-key-pressed',
		key: 'Enter',
		triggerDisabled: false,
		cause: 'key',
	}),
	'trigger-key-pressed/disabled': sent(
		{ type: 'trigger-key-pressed', key: 'ArrowUp', triggerDisabled: false, cause: 'key' },
		{ disabled: true },
	),
	'trigger-key-pressed/trigger-disabled': sent({
		type: 'trigger-key-pressed',
		key: 'ArrowDown',
		triggerDisabled: true,
		cause: 'key',
	}),
	'trigger-approached': sent({ type: 'trigger-approached', by: 'focus' }),
	'trigger-approached/mousedown': sent({ type: 'trigger-approached', by: 'mousedown' }),
	'trigger-approached/disabled': sent({ type: 'trigger-approached', by: 'focus' }, { disabled: true }),
	'item-hovered': sent({ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true }),
	'item-hovered/still': sent({ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: false }),
	'item-hovered/off': sent(
		{ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true },
		{ highlightItemOnHover: false },
	),
	'items-left': sent({ type: 'items-left', pointerType: 'mouse', to: 'outside' }),
	'items-left/touch': sent({ type: 'items-left', pointerType: 'touch', to: 'outside' }),
	'item-pressed': sent({ type: 'item-pressed', key: 'c', cause: 'click' }),
	'item-pressed/highlighted': sent({ type: 'item-pressed', key: 'b', cause: 'click' }),
	'item-pressed/disabled-item': sent({ type: 'item-pressed', key: 'd', cause: 'click' }),
	'item-pressed/read-only': sent({ type: 'item-pressed', key: 'c', cause: 'click' }, { readOnly: true }),
	'item-link-pressed': sent({ type: 'item-link-pressed', target: 'hash', key: 'c', cause: 'click' }),
	'item-link-pressed/page': sent({ type: 'item-link-pressed', target: 'page', key: 'c', cause: 'click' }),
	'item-link-pressed/skips-item-pressed': sent({ type: 'item-link-pressed', target: 'hash', key: 'c', cause: 'click' }),
	'list-enter-pressed': sent({ type: 'list-enter-pressed', cause: 'enter' }),
	'hidden-input-autofilled': sent({ type: 'hidden-input-autofilled', value: 'cherry', cause: 'input' }),
	'hidden-input-autofilled/in-collection': sent(
		{ type: 'hidden-input-autofilled', value: 'elderberry', cause: 'input' },
		{ collection: ['Elderberry'] },
	),
	'hidden-input-focused': sent({ type: 'hidden-input-focused' }),
	'clear-pressed': sent({ type: 'clear-pressed', cause: 'click' }),
	'clear-pressed/disabled': sent({ type: 'clear-pressed', cause: 'click' }, { disabled: true }),
	'chip-remove-pressed': sent({
		type: 'chip-remove-pressed',
		index: 0,
		modality: 'pointer',
		disabled: false,
		cause: 'click',
	}),
	'chip-remove-pressed/missing': sent({
		type: 'chip-remove-pressed',
		index: 5,
		modality: 'pointer',
		disabled: false,
		cause: 'click',
	}),
	'chip-remove-pressed/read-only': sent(
		{ type: 'chip-remove-pressed', index: 0, modality: 'pointer', disabled: false, cause: 'click' },
		{ readOnly: true },
	),
	'chip-remove-pressed/disabled': sent({
		type: 'chip-remove-pressed',
		index: 0,
		modality: 'pointer',
		disabled: true,
		cause: 'click',
	}),
	'chip-remove-pressed/keyboard': sent({
		type: 'chip-remove-pressed',
		index: 0,
		modality: 'keyboard',
		disabled: false,
		cause: 'key',
	}),
	'chip-key-pressed': sent(chipPressed('ArrowLeft')),
	'chip-key-pressed/past-last': sent(chipPressed('ArrowRight')),
	'chip-key-pressed/remove': sent(chipPressed('Backspace', 0)),
	'chip-key-pressed/open': sent(chipPressed('ArrowDown')),
	'chip-key-pressed/character': sent(chipPressed('a')),
	'chip-key-pressed/read-only': sent(chipPressed('ArrowLeft'), { readOnly: true }),
	'list-rendered': sent({ type: 'list-rendered' }),
	'list-removed': sent({ type: 'list-removed' }),
	'list-changes-rendered': sent({ type: 'list-changes-rendered' }),
	'list-changes-rendered/label-match': sent(
		{ type: 'list-changes-rendered' },
		{ itemToStringLabel: (value) => (value === 'Date' ? 'Elderberry' : value) },
	),
	'popup-opened': sent({ type: 'popup-opened', modality: 'pointer', by: 'program' }),
	'popup-opened/keyboard': sent({ type: 'popup-opened', modality: 'keyboard', by: 'program' }),
	'popup-opened/given': sent({ type: 'popup-opened', modality: 'pointer', by: 'program' }, given('Cherry')),
	'popup-opened/given-left': sent({ type: 'popup-opened', modality: 'pointer', by: 'program' }, given('an')),
	'popup-opened/auto': sent(
		{ type: 'popup-opened', modality: 'pointer', by: 'program' },
		{ autoHighlight: 'when-filtered' },
	),
	'popup-opened/auto-pressed': sent(
		{ type: 'popup-opened', modality: 'pointer', by: 'press' },
		{ autoHighlight: 'when-filtered' },
	),
	'open-granted': sent({ type: 'open-granted' }),
	'open-refused': sent({ type: 'open-refused' }),
	'popup-closed': sent({ type: 'popup-closed' }),
	'popup-hidden': sent({ type: 'popup-hidden' }),
	destroyed: sent({ type: 'destroyed' }),
} satisfies Record<string, Sent<Event>>;

export type ColumnName = keyof typeof columns;

export function outcomeOf(row: Row, column: ColumnName): string {
	const start = starts[row];
	const { event, context } = columns[column];
	const result = step(start, event, context);
	const state = result.state === start ? 'same' : describeState(result.state);
	const described = [...result.commands.map(describeCommand), ...describeRequest(result.result)];
	const commands = described.length === 0 ? '-' : described.join(', ');
	return `${state} | ${describeResult(result.result)} | ${commands}`;
}

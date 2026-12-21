import type { BrnModifierKey } from '@spartan-ng/brain/core';
import {
	brnInitialCommandState,
	type BrnCommandContext,
	type BrnCommandEvent,
	type BrnCommandState,
} from './brn-command-model';
import { nextBrnCommandState } from './brn-command-steps';

const noop = () => undefined;

export const CONTEXT: BrnCommandContext = {
	vimBindings: true,
	highlighted: 'a',
	entries: [
		{ key: 'first', text: 'First' },
		{ key: 'a', text: 'A' },
		{ key: 'b', text: 'Bee' },
		{ key: 'gone', text: 'Gone' },
		{ key: 'apple', text: 'Apple' },
	],
	stops: [
		{ key: 'first', group: null, disabled: false },
		{ key: 'a', group: 'letters', disabled: false },
		{ key: 'b', group: 'letters', disabled: false },
		{ key: 'gone', group: 'letters', disabled: true },
		{ key: 'apple', group: 'fruits', disabled: false },
	],
};

export function press(key: string, modifiers: readonly BrnModifierKey[] = [], composing = false): BrnCommandEvent {
	return { type: 'key-pressed', press: { key, modifiers, composing } };
}

const live = brnInitialCommandState();

export const starts = {
	live,
	'live/disabled': {
		kind: 'live',
		disabled: { input: true, form: false },
		forms: { change: null, touch: null },
		boundValue: null,
		ordering: 'settled',
	},
	'live/forms': {
		kind: 'live',
		disabled: { input: false, form: false },
		forms: { change: noop, touch: noop },
		boundValue: null,
		ordering: 'settled',
	},
	'live/bound': {
		kind: 'live',
		disabled: { input: false, form: false },
		forms: { change: null, touch: null },
		boundValue: 'Bee',
		ordering: 'settled',
	},
	'live/ordering': {
		kind: 'live',
		disabled: { input: false, form: false },
		forms: { change: null, touch: null },
		boundValue: null,
		ordering: 'pending',
	},
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnCommandState>;

export const columns = {
	'key-pressed/enter': press('Enter'),
	'key-pressed/arrow-down': press('ArrowDown'),
	'key-pressed/meta-up': press('ArrowUp', ['Meta']),
	'key-pressed/alt-down': press('ArrowDown', ['Alt']),
	'key-pressed/vim-k': press('k', ['Control']),
	'key-pressed/home': press('Home'),
	'key-pressed/composing': press('Enter', [], true),
	'item-pressed': { type: 'item-pressed', key: 'b' },
	'item-pressed/disabled': { type: 'item-pressed', key: 'gone' },
	'item-hovered': { type: 'item-hovered', key: 'b', pointerType: 'mouse' },
	'item-registered': { type: 'item-registered', entry: { key: 'b', text: 'Bee' } },
	'item-registered/other': { type: 'item-registered', entry: { key: 'apple', text: 'Apple' } },
	'item-changed': { type: 'item-changed', entry: { key: 'b', text: 'Bee' } },
	'value-input-changed': { type: 'value-input-changed', value: 'Bee' },
	'value-input-changed/highlighted': { type: 'value-input-changed', value: 'A' },
	'value-input-changed/unset': { type: 'value-input-changed', value: null },
	'search-proposed': { type: 'search-proposed', value: 'ap', reason: 'input-change' },
	'search-input-changed': { type: 'search-input-changed', value: 'ap' },
	'form-value-written': { type: 'form-value-written', value: 'ap' },
	'disabled-input-changed': { type: 'disabled-input-changed', disabled: false },
	'form-disabled-changed': { type: 'form-disabled-changed', disabled: true },
	'form-change-registered': { type: 'form-change-registered', listener: noop },
	'form-touch-registered': { type: 'form-touch-registered', listener: noop },
	'input-blurred': { type: 'input-blurred' },
	'items-rendered': { type: 'items-rendered' },
	'render-passed': { type: 'render-passed' },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, BrnCommandEvent>;

export type Row = keyof typeof starts;
export type Column = keyof typeof columns;

function describeState(state: BrnCommandState): string {
	switch (state.kind) {
		case 'live': {
			const disabled = `disabled ${state.disabled.input ? 'input' : '-'},${state.disabled.form ? 'form' : '-'}`;
			const forms = `forms ${state.forms.change === null ? '-' : 'change'},${state.forms.touch === null ? '-' : 'touch'}`;
			const ordering = state.ordering === 'pending' ? ' | ordering' : '';
			return `live | ${disabled} | ${forms} | bound ${state.boundValue ?? '-'}${ordering}`;
		}
		case 'destroyed': {
			return 'destroyed';
		}
	}
}

export function outcomeOf(row: Row, column: Column, context: BrnCommandContext = CONTEXT): string {
	const step = nextBrnCommandState(starts[row], columns[column], context);
	const prevent = step.result.preventDefault ? 'prevent' : 'default';
	return `${describeState(step.state)} | ${prevent} | ${JSON.stringify(step.commands)}`;
}

import type { BrnTextDirection } from '@spartan-ng/brain/core';
import { BRN_LIST_NO_HIGHLIGHT } from '@spartan-ng/brain/core/pure';
import type { BrnFilterKeyPress } from '@spartan-ng/brain/filter-next';
import { brnComboboxHighlightCommands } from './brn-combobox-highlight';
import { brnComboboxHighlightOf } from './brn-combobox-list';
import {
	BRN_COMBOBOX_CONSUMED,
	BRN_COMBOBOX_HANDLED,
	BRN_COMBOBOX_PASSED,
	type BrnComboboxChipKeyPress,
	type BrnComboboxChipsAround,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxLive,
	type BrnComboboxStep,
	brnComboboxRequesting,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxProposed } from './brn-combobox-selection';

type Live<Key, Value, Cause> = BrnComboboxLive<Key, Value, Cause>;
type Step<Key, Value, Cause> = BrnComboboxStep<Key, Value, Cause>;
type Command<Key, Value, Cause> = BrnComboboxCommand<Key, Value, Cause>;

function chipKeys(direction: BrnTextDirection): readonly [string, string] {
	switch (direction) {
		case 'ltr': {
			return ['ArrowLeft', 'ArrowRight'];
		}
		case 'rtl': {
			return ['ArrowRight', 'ArrowLeft'];
		}
	}
}

function focusChip<Key, Value, Cause>(index: number, count: number): Command<Key, Value, Cause> {
	return index >= 0 && index < count ? { type: 'focus-chip', index } : { type: 'focus-input' };
}

export function brnComboboxTowardChips<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	press: BrnFilterKeyPress,
	direction: BrnTextDirection,
	chips: BrnComboboxChipsAround,
): Step<Key, Value, Cause> | null {
	if (chips.kind === 'outside' || state.value.kind !== 'multiple' || state.value.values.length === 0) return null;
	const start = press.caret.kind === 'field' ? (press.caret.start ?? 0) : 0;
	if (press.key !== chipKeys(direction)[0] || start !== 0) return null;
	const commands: readonly Command<Key, Value, Cause>[] =
		chips.count > 0 ? [{ type: 'focus-chip', index: chips.count - 1 }] : [];
	return brnComboboxStepped(state, commands, BRN_COMBOBOX_HANDLED);
}

function removed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	press: BrnComboboxChipKeyPress<Cause>,
): Step<Key, Value, Cause> {
	const { index, count, cause } = press;
	const focus = focusChip<Key, Value, Cause>(index >= count - 1 ? index - 1 : index + 1, count);
	if (state.value.kind !== 'multiple' || state.value.values[index] === undefined || index < 0) {
		return brnComboboxStepped(state, [focus], BRN_COMBOBOX_CONSUMED);
	}
	const values = state.value.values.filter((_, at) => at !== index);
	const cleared: Live<Key, Value, Cause> =
		state.kind === 'open' ? { ...state, highlight: BRN_LIST_NO_HIGHLIGHT } : state;
	const highlight = brnComboboxHighlightCommands<Key, Value, Cause>(
		brnComboboxHighlightOf(state),
		brnComboboxHighlightOf(cleared),
		'keyboard',
	);
	const proposed = brnComboboxProposed(cleared, { kind: 'multiple', values }, { reason: 'none' }, cause, highlight, [
		focus,
	]);
	return { ...proposed, result: BRN_COMBOBOX_CONSUMED };
}

function printable(press: BrnComboboxChipKeyPress<unknown>): boolean {
	const held = press.modifiers.some((modifier) => modifier === 'Control' || modifier === 'Meta' || modifier === 'Alt');
	return press.key.length === 1 && !held;
}

export function brnComboboxChipKeyPressed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	press: BrnComboboxChipKeyPress<Cause>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (context.disabled || context.readOnly) return brnComboboxUnchanged(state);
	const [previous, next] = chipKeys(press.direction);
	const toInput: readonly Command<Key, Value, Cause>[] = [{ type: 'focus-input' }];
	if (press.key === previous) {
		return brnComboboxStepped(state, [focusChip(press.index - 1, press.count)], BRN_COMBOBOX_HANDLED);
	}
	if (press.key === next) {
		return brnComboboxStepped(state, [focusChip(press.index + 1, press.count)], BRN_COMBOBOX_HANDLED);
	}
	switch (press.key) {
		case 'Backspace':
		case 'Delete': {
			return removed(state, press);
		}
		case 'Enter':
		case ' ': {
			return brnComboboxStepped(state, toInput, BRN_COMBOBOX_CONSUMED);
		}
		case 'ArrowDown':
		case 'ArrowUp': {
			const step = brnComboboxStepped<Key, Value, Cause>(state, toInput, BRN_COMBOBOX_CONSUMED);
			if (state.kind === 'open') return step;
			return brnComboboxRequesting(step, { kind: 'open', reason: 'list-navigation' });
		}
	}
	return printable(press) ? brnComboboxStepped(state, toInput, BRN_COMBOBOX_PASSED) : brnComboboxUnchanged(state);
}

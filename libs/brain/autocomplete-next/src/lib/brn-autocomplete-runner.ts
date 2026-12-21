import type { BrnComboboxItemRef } from '@spartan-ng/brain/combobox-next';
import type { BrnHighlightReason } from '@spartan-ng/brain/core';
import type {
	BrnAutocompleteCommand,
	BrnAutocompleteEvent,
	BrnAutocompleteValueReason,
} from './model/brn-autocomplete-model';

type Item = BrnComboboxItemRef;
export type BrnAutocompleteProgramEvent = BrnAutocompleteEvent<Item, unknown, Event>;
export type BrnAutocompleteProgramCommand = BrnAutocompleteCommand<Item, Event>;

export interface BrnAutocompleteRunTarget {
	propose(value: string, reason: BrnAutocompleteValueReason, cause: Event | null): void;
	highlighted(key: Item | null, index: number, reason: BrnHighlightReason, event: Event | null): void;
	input(): HTMLInputElement | null;
	trigger(): HTMLElement | null;
	list(): HTMLElement | null;
	submit(value: string): void;
	submitHidden(): void;
	awaitSubmitRender(): void;
	awaitRender(): void;
}

function submitThrough(
	command: Extract<BrnAutocompleteProgramCommand, { readonly type: 'request-submit' }>,
	target: BrnAutocompleteRunTarget,
): void {
	switch (command.through) {
		case 'visible-input': {
			target.submit(command.value);
			return;
		}
		case 'hidden-input': {
			target.submitHidden();
			return;
		}
	}
}

export function brnRunAutocompleteCommand(
	command: BrnAutocompleteProgramCommand,
	target: BrnAutocompleteRunTarget,
): void {
	switch (command.type) {
		case 'propose-value': {
			target.propose(command.value, command.reason, command.cause);
			return;
		}
		case 'report-highlight': {
			target.highlighted(command.key, command.index, command.reason, null);
			return;
		}
		case 'report-pointer-highlight': {
			target.highlighted(command.key, command.index, command.reason, command.cause);
			return;
		}
		case 'scroll-into-view': {
			command.key.element.scrollIntoView({ block: 'nearest' });
			return;
		}
		case 'move-caret': {
			const input = target.input();
			if (input === null) return;
			const at = command.to === 'start' ? 0 : input.value.length;
			input.setSelectionRange(at, at);
			const amount = input.scrollWidth - input.clientWidth;
			const end = getComputedStyle(input).direction === 'rtl' ? -amount : amount;
			input.scrollLeft = command.to === 'start' ? 0 : end;
			return;
		}
		case 'focus-input': {
			target.input()?.focus();
			return;
		}
		case 'forward-focus': {
			const input = command.to === 'trigger' ? null : target.input();
			(input ?? target.trigger())?.focus();
			return;
		}
		case 'reset-scroll': {
			const list = target.list();
			if (list !== null) list.scrollTop = 0;
			return;
		}
		case 'request-submit': {
			submitThrough(command, target);
			return;
		}
		case 'await-submit-render': {
			target.awaitSubmitRender();
			return;
		}
		case 'await-list-render': {
			target.awaitRender();
			return;
		}
	}
}

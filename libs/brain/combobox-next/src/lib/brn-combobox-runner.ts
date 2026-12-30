import type { BrnHighlightReason } from '@spartan-ng/brain/core';
import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';
import type { BrnComboboxTextField } from './brn-combobox-keys';
import type {
	BrnComboboxChangeReason,
	BrnComboboxCommand,
	BrnComboboxEntry,
	BrnComboboxEntryRole,
	BrnComboboxEvent,
	BrnComboboxFocusTarget,
	BrnComboboxValueReason,
} from './model/brn-combobox-model';

export interface BrnComboboxItemRef {
	readonly element: HTMLElement;
	value(): unknown;
	label(): string;
	disabled(): boolean;
	group(): string | null;
	role(): BrnComboboxEntryRole<unknown>;
}

type Item = BrnComboboxItemRef;
export type BrnComboboxProgramEvent = BrnComboboxEvent<Item, unknown, Event>;
export type BrnComboboxProgramCommand = BrnComboboxCommand<Item, unknown, Event>;

export interface BrnComboboxRunTarget {
	propose(value: BrnSelectedValue<unknown>, reason: BrnComboboxValueReason, cause: Event | null): void;
	proposeInput(value: string, reason: BrnComboboxChangeReason, cause: Event | null): void;
	highlighted(key: Item | null, index: number, reason: BrnHighlightReason): void;
	input(): BrnComboboxTextField | null;
	trigger(): HTMLElement | null;
	scroller(): Element | null;
	chip(index: number): HTMLElement | null;
	renameTriggers(): void;
	keepMounted(keep: boolean): void;
	afterRender(done: () => void): void;
	isHighlighted(key: Item): boolean;
	send(event: BrnComboboxProgramEvent): void;
}

export function brnComboboxFocusElement(
	to: BrnComboboxFocusTarget,
	target: Pick<BrnComboboxRunTarget, 'input' | 'trigger'>,
): HTMLElement | null {
	switch (to) {
		case 'trigger': {
			return target.trigger();
		}
		case 'input-or-trigger': {
			return target.input() ?? target.trigger();
		}
	}
}

export function brnRunComboboxCommand(command: BrnComboboxProgramCommand, target: BrnComboboxRunTarget): void {
	switch (command.type) {
		case 'propose-value': {
			target.propose(command.value, command.reason, command.cause);
			return;
		}
		case 'propose-input-value': {
			target.proposeInput(command.value, command.reason, command.cause);
			return;
		}
		case 'report-highlight': {
			target.highlighted(command.key, command.index, command.reason);
			return;
		}
		case 'scroll-into-view': {
			const { key } = command;
			target.afterRender(() => {
				if (target.isHighlighted(key)) key.element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
			});
			return;
		}
		case 'reset-scroll': {
			const scroller = target.scroller();
			if (scroller !== null) scroller.scrollTop = 0;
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
		case 'keep-mounted': {
			target.keepMounted(command.keep);
			return;
		}
		case 'rename-triggers': {
			target.renameTriggers();
			return;
		}
		case 'focus-chip': {
			target.chip(command.index)?.focus();
			return;
		}
		case 'await-list-render': {
			target.afterRender(() => {
				target.send({ type: 'list-changes-rendered' });
			});
			return;
		}
		case 'forward-focus': {
			brnComboboxFocusElement(command.to, target)?.focus();
			return;
		}
	}
}

export function brnComboboxFollows(item: Item, other: Item): boolean {
	return (other.element.compareDocumentPosition(item.element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

export function brnComboboxEntryOf(item: Item): BrnComboboxEntry<Item, unknown> {
	return {
		key: item,
		value: item.value(),
		label: item.label(),
		disabled: item.disabled(),
		group: item.group(),
		role: item.role(),
	};
}

import type { BrnHighlightReason, BrnMs, BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core';
import type {
	BrnSelectCommand,
	BrnSelectEntry,
	BrnSelectEvent,
	BrnSelectScrollMeasure,
	BrnSelectState,
	BrnSelectTimer,
	BrnSelectedValue,
} from './model/brn-select-model';

export interface BrnSelectItemRef {
	readonly element: HTMLElement;
	value(): unknown;
	label(): string | null;
	disabled(): boolean;
}

export interface BrnSelectTimeCommand {
	readonly type: 'after-delay';
	readonly delay: BrnMs;
	readonly token: BrnSelectTimer;
}

type Item = BrnSelectItemRef;
export type BrnSelectProgramEvent = BrnSelectEvent<Item, unknown, Event>;
export type BrnSelectProgramCommand = BrnSelectCommand<Item, unknown, Event>;

export interface BrnSelectRunTarget {
	readonly time: BrnTimeExecutor<BrnSelectTimeCommand>;
	scroller(): HTMLElement | null;
	popup(): HTMLElement | null;
	trigger(): HTMLElement | null;
	arrowHeight(): number;
	keepMounted(keep: boolean): void;
	items(): readonly Item[];
	propose(value: BrnSelectedValue<unknown>, cause: Event | null): void;
	highlighted(key: Item | null, index: number, reason: BrnHighlightReason): void;
	send(event: BrnSelectProgramEvent): void;
}

export function brnSelectArrowHeight(popup: HTMLElement | null, state: BrnSelectState<Item, unknown>): number {
	if (popup === null || state.kind !== 'open' || state.autoScroll === null) return 0;
	return popup.querySelector<HTMLElement>(`[aria-hidden][data-direction="${state.autoScroll}"]`)?.offsetHeight ?? 0;
}

export function brnSelectScrollMeasure(target: BrnSelectRunTarget): BrnSelectScrollMeasure | null {
	const scroller = target.scroller();
	if (scroller === null) return null;
	return {
		scrollTop: brnPx(scroller.scrollTop),
		maxScrollTop: brnPx(Math.max(0, scroller.scrollHeight - scroller.clientHeight)),
		clientHeight: brnPx(scroller.clientHeight),
		arrowHeight: brnPx(target.arrowHeight()),
		items: target.items().map((item) => ({
			top: brnPx(item.element.offsetTop),
			height: brnPx(item.element.offsetHeight),
		})),
	};
}

export function brnSelectTimeEnded(ended: BrnTimeEnded<BrnSelectTimeCommand>, target: BrnSelectRunTarget): void {
	switch (ended.token) {
		case 'selection-guard': {
			target.send({ type: 'selection-guard-elapsed' });
			return;
		}
		case 'scroll-tick': {
			target.send({ type: 'scroll-tick-elapsed', measure: brnSelectScrollMeasure(target) });
			return;
		}
	}
}

export function brnRunSelectCommand(command: BrnSelectProgramCommand, target: BrnSelectRunTarget): void {
	switch (command.type) {
		case 'propose-change': {
			target.propose(command.value, command.cause);
			return;
		}
		case 'start-timer': {
			target.time.cancel(command.timer);
			target.time.run({ type: 'after-delay', delay: command.ms, token: command.timer });
			return;
		}
		case 'cancel-timer': {
			target.time.cancel(command.timer);
			return;
		}
		case 'report-highlight': {
			target.highlighted(command.key, command.index, command.reason);
			return;
		}
		case 'scroll-into-view': {
			command.key.element.scrollIntoView({ block: 'nearest' });
			return;
		}
		case 'click-item': {
			command.key.element.click();
			target.send({ type: 'echo-ended' });
			return;
		}
		case 'focus-item': {
			command.key.element.focus({ preventScroll: command.preventScroll });
			return;
		}
		case 'focus-popup': {
			target.popup()?.focus({ preventScroll: true });
			return;
		}
		case 'focus-trigger': {
			target.trigger()?.focus();
			return;
		}
		case 'scroll-list': {
			const scroller = target.scroller();
			if (scroller !== null) scroller.scrollTop = command.top;
			return;
		}
		case 'keep-items-mounted': {
			target.keepMounted(command.keep);
			return;
		}
	}
}

export function brnSelectFollows(item: Item, other: Item): boolean {
	return (other.element.compareDocumentPosition(item.element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

export function brnSelectEntryOf(item: Item): BrnSelectEntry<Item, unknown> {
	return { key: item, value: item.value(), label: item.label(), disabled: item.disabled() };
}

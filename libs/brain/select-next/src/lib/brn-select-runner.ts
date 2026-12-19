import { type DestroyRef, type Injector, afterNextRender, isDevMode } from '@angular/core';
import type { BrnHighlightReason, BrnMs, BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core';
import type { BrnSelectListSource } from './model/brn-select-list-part';
import type {
	BrnSelectCommand,
	BrnSelectEntry,
	BrnSelectEvent,
	BrnSelectScrollMeasure,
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

export const BRN_SELECT_SECOND_LIST =
	'BrnSelectList: a second list was ignored. A select popup has one list, and the first one stays. ' +
	'Fix: remove the second `brnSelectList` from the popup.';

export interface BrnSelectListHandle {
	readonly element: HTMLElement;
}

type Item = BrnSelectItemRef;
type List = BrnSelectListHandle;
export type BrnSelectProgramEvent = BrnSelectEvent<Item, unknown, List, Event>;
export type BrnSelectProgramCommand = BrnSelectCommand<Item, unknown, List, Event>;

export interface BrnSelectRunTarget {
	readonly time: BrnTimeExecutor<BrnSelectTimeCommand>;
	readonly injector: Injector;
	readonly destroyRef: DestroyRef;
	scroller(): HTMLElement | null;
	popup(): HTMLElement | null;
	trigger(): HTMLElement | null;
	keepMounted(keep: boolean): void;
	measure(source: BrnSelectListSource<List>): void;
	items(): readonly Item[];
	propose(value: BrnSelectedValue<unknown>, cause: Event | null): void;
	highlighted(key: Item | null, index: number, reason: BrnHighlightReason): void;
	send(event: BrnSelectProgramEvent): void;
}

export function brnSelectScrollMeasure(target: BrnSelectRunTarget): BrnSelectScrollMeasure | null {
	const scroller = target.scroller();
	if (scroller === null) return null;
	return {
		scrollTop: brnPx(scroller.scrollTop),
		maxScrollTop: brnPx(Math.max(0, scroller.scrollHeight - scroller.clientHeight)),
		clientHeight: brnPx(scroller.clientHeight),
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
		case 'measure-list': {
			if (target.destroyRef.destroyed) return;
			afterNextRender(
				{
					read: () => {
						target.measure(command.source);
					},
				},
				{ injector: target.injector },
			);
			return;
		}
		case 'report-second-list': {
			if (isDevMode()) console.error(BRN_SELECT_SECOND_LIST, command.held.element, command.rejected.element);
			return;
		}
		case 'scroll-list': {
			const scroller = target.scroller();
			if (scroller !== null) scroller.scrollTop = command.top;
			return;
		}
		case 'notify-selection': {
			for (const notice of command.notices) notice.indicator.displayChanged(notice.shown);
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

export function brnSelectScroller(popup: HTMLElement | null, source: BrnSelectListSource<List>): HTMLElement | null {
	switch (source.kind) {
		case 'popup': {
			return popup;
		}
		case 'list': {
			return source.ref.element;
		}
	}
}

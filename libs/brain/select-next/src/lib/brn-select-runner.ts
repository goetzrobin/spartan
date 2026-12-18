import type { BrnHighlightReason, BrnMs, BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core';
import type { BrnFilterCommand } from '@spartan-ng/brain/filter-next';
import type {
	BrnSelectCommand,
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

type Item = BrnSelectItemRef;

export interface BrnSelectRunTarget {
	readonly time: BrnTimeExecutor<BrnSelectTimeCommand>;
	scroller(): HTMLElement | null;
	popup(): HTMLElement | null;
	trigger(): HTMLElement | null;
	arrowHeight(): number;
	items(): readonly Item[];
	propose(value: BrnSelectedValue<unknown>): void;
	highlight(key: Item | null, reason: BrnHighlightReason): void;
	highlighted(key: Item | null, index: number, reason: BrnHighlightReason): void;
	send(event: BrnSelectEvent<Item, unknown>): void;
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
			const measure = brnSelectScrollMeasure(target);
			if (measure !== null) target.send({ type: 'scroll-tick-elapsed', measure });
			return;
		}
	}
}

export function brnRunSelectCommand(command: BrnSelectCommand<Item, unknown>, target: BrnSelectRunTarget): void {
	switch (command.type) {
		case 'propose-change': {
			target.propose(command.value);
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
		case 'highlight-item': {
			target.highlight(command.key, command.reason);
			return;
		}
		case 'focus-item': {
			command.key.element.focus({ preventScroll: true });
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
	}
}

export function brnRunSelectListCommand(command: BrnFilterCommand<Item>, target: BrnSelectRunTarget): void {
	switch (command.type) {
		case 'report-highlight': {
			target.highlighted(command.key, command.index, command.reason);
			if (command.key === null) target.popup()?.focus({ preventScroll: true });
			else command.key.element.focus({ preventScroll: command.reason === 'pointer' });
			return;
		}
		case 'scroll-into-view': {
			command.key.element.scrollIntoView({ block: 'nearest' });
			return;
		}
		case 'propose-value':
		case 'focus-input':
		case 'activate-item':
		case 'release-item': {
			return;
		}
	}
}

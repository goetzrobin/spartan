import { type DestroyRef, type Injector, afterNextRender, isDevMode } from '@angular/core';
import type { BrnHighlightReason, BrnMs, BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core';
import {
	type BrnSelectAlignParts,
	brnClearSelectAlignment,
	brnMeasureAlignedSelectScroll,
	brnMeasureSelectAlignment,
	brnPlaceAlignedSelect,
	brnResetAlignedSelectHeight,
	brnResizeAlignedSelect,
	brnSizeAlignedSelect,
} from './brn-select-align-dom';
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
	positioner(): HTMLElement | null;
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

export const BRN_SELECT_VALUE_PART = 'data-brn-select-value';
export const BRN_SELECT_ITEM_TEXT_PART = 'data-brn-select-item-text';

function alignParts(target: BrnSelectRunTarget, scroller: HTMLElement | null): BrnSelectAlignParts | null {
	const [trigger, positioner, popup] = [target.trigger(), target.positioner(), target.popup()];
	if (trigger === null || positioner === null || popup === null || scroller === null) return null;
	return { trigger, positioner, popup, scroller };
}

function settled(target: BrnSelectRunTarget, source: BrnSelectListSource<List>, scroller: HTMLElement): void {
	target.send({
		type: 'aligned-list-settled',
		source,
		metrics: {
			scrollTop: brnPx(scroller.scrollTop),
			maxScrollTop: brnPx(Math.max(0, scroller.scrollHeight - scroller.clientHeight)),
		},
	});
}

type AlignCommand = Extract<
	BrnSelectProgramCommand,
	{
		readonly type:
			| 'measure-alignment'
			| 'size-aligned-popup'
			| 'place-aligned-popup'
			| 'measure-aligned-scroll'
			| 'resize-aligned-popup';
	}
>;

function runAlignCommand(command: AlignCommand, target: BrnSelectRunTarget): void {
	const sourced = command.type === 'measure-alignment' || command.type === 'size-aligned-popup';
	const scroller = sourced ? target.scroller() : brnSelectScroller(target.popup(), command.source);
	const parts = alignParts(target, scroller);
	if (parts === null) {
		if (sourced) target.send({ type: 'alignment-unmeasurable' });
		return;
	}
	switch (command.type) {
		case 'measure-alignment': {
			const value = parts.trigger.querySelector<HTMLElement>(`[${BRN_SELECT_VALUE_PART}]`);
			const text = command.text?.element.querySelector<HTMLElement>(`[${BRN_SELECT_ITEM_TEXT_PART}]`) ?? null;
			target.send({ type: 'alignment-measured', measure: brnMeasureSelectAlignment(parts, value, text) });
			return;
		}
		case 'size-aligned-popup': {
			target.send({ type: 'alignment-sized', ...brnSizeAlignedSelect(parts, command) });
			return;
		}
		case 'place-aligned-popup': {
			brnPlaceAlignedSelect(parts, command.pin, command.originY);
			settled(target, command.source, parts.scroller);
			return;
		}
		case 'measure-aligned-scroll': {
			const scroll = brnMeasureAlignedSelectScroll(parts);
			target.send({ type: 'aligned-scroll-measured', source: command.source, scroll });
			return;
		}
		case 'resize-aligned-popup': {
			brnResizeAlignedSelect(parts, command.height, command.scroll, command.tolerance);
			settled(target, command.source, parts.scroller);
			return;
		}
	}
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
		case 'measure-alignment':
		case 'size-aligned-popup':
		case 'place-aligned-popup':
		case 'measure-aligned-scroll':
		case 'resize-aligned-popup': {
			runAlignCommand(command, target);
			return;
		}
		case 'clear-alignment': {
			brnClearSelectAlignment(
				target.positioner(),
				target.popup(),
				brnSelectScroller(target.popup(), command.source),
				command.overflow,
			);
			return;
		}
		case 'reset-aligned-height': {
			brnResetAlignedSelectHeight(target.positioner());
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

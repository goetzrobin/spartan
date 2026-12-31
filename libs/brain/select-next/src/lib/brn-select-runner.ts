import { DOCUMENT, type DestroyRef, type Injector, afterNextRender, isDevMode } from '@angular/core';
import type { BrnHighlightReason, BrnMs, BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core';
import {
	type BrnSelectAlignParts,
	type BrnSelectMeasuredPart,
	brnClearSelectAlignment,
	brnMeasureAlignedSelectScroll,
	brnMeasureSelectAlignment,
	brnPlaceAlignedSelect,
	brnResetAlignedSelectHeight,
	brnResetSelectPopupOrigin,
	brnResizeAlignedSelect,
	brnSizeAlignedSelect,
} from './brn-select-align-dom';
import { brnSelectAwaitNextPress, brnSelectScroller } from './brn-select-run-dom';
import type { BrnSelectListSource } from './model/brn-select-list-part';
import type {
	BrnSelectCommand,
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

export const BRN_SELECT_SECOND_LIST =
	'BrnSelectList: a second list was ignored. A select popup has one list, and the first one stays. ' +
	'Fix: remove the second `brnSelectList` from the popup.';

export interface BrnSelectListHandle {
	readonly element: HTMLElement;
}

export interface BrnSelectIndicatorHandle {
	readonly displayChanged: (shown: boolean) => void;
}

type Item = BrnSelectItemRef;
type List = BrnSelectListHandle;
type Mark = BrnSelectIndicatorHandle;
type Part = BrnSelectMeasuredPart;
export type BrnSelectProgramEvent = BrnSelectEvent<Item, unknown, List, Mark, Part, Event>;
export type BrnSelectProgramCommand = BrnSelectCommand<Item, unknown, List, Mark, Part, Event>;
export type BrnSelectProgramState = BrnSelectState<Item, unknown, List, Mark, Part>;

export interface BrnSelectRunTarget {
	readonly time: BrnTimeExecutor<BrnSelectTimeCommand>;
	readonly injector: Injector;
	readonly destroyRef: DestroyRef;
	scroller(): HTMLElement | null;
	positioner(): HTMLElement | null;
	popup(): HTMLElement | null;
	trigger(): HTMLElement | null;
	keepMounted(keep: boolean): void;
	releasePlacement(): void;
	measure(source: BrnSelectListSource<List>): void;
	items(): readonly Item[];
	propose(value: BrnSelectedValue<unknown>, cause: Event | null): void;
	highlighted(key: Item | null, index: number, reason: BrnHighlightReason): void;
	proposeQuery(command: Extract<BrnSelectProgramCommand, { readonly type: 'propose-query' }>): void;
	input(): HTMLElement | null;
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
			const measure = brnMeasureSelectAlignment(parts, command.value, command.text?.text ?? null);
			target.send({ type: 'alignment-measured', measure });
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

function afterRender(target: BrnSelectRunTarget, read: () => void): void {
	if (target.destroyRef.destroyed) return;
	afterNextRender({ read }, { injector: target.injector });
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
		case 'propose-query': {
			target.proposeQuery(command);
			return;
		}
		case 'await-next-press': {
			brnSelectAwaitNextPress(target.injector.get(DOCUMENT), target.destroyRef, () => {
				target.send({ type: 'next-press-began' });
			});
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
		case 'focus-trigger':
		case 'focus-input': {
			const input = command.type === 'focus-input';
			(input ? target.input() : target.trigger())?.focus({ preventScroll: input });
			return;
		}
		case 'measure-list': {
			afterRender(target, () => {
				target.measure(command.source);
			});
			return;
		}
		case 'settle-opening': {
			afterRender(target, () => {
				target.send({ type: 'opening-settled', opening: command.opening });
			});
			return;
		}
		case 'reconcile-items': {
			afterRender(target, () => {
				target.send({ type: 'items-settled' });
			});
			return;
		}
		case 'capture-initial': {
			afterRender(target, () => {
				target.send({ type: 'initialised' });
			});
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
		case 'reset-popup-origin': {
			brnResetSelectPopupOrigin(target.popup());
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
		case 'release-placement': {
			target.releasePlacement();
			return;
		}
	}
}

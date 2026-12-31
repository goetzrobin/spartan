import { type DestroyRef, type Injector, afterNextRender } from '@angular/core';
import type { BrnMs, BrnTimeEnded, BrnTimeExecutor, BrnUnhighlightCause } from '@spartan-ng/brain/core';
import { brnRevealInList } from './brn-menu-dom';
import type { BrnMenuFilterCommand } from './model/brn-menu-focus-state';
import type { BrnMenuCommand, BrnMenuEntry, BrnMenuEvent, BrnMenuRenderedFocus } from './model/brn-menu-model';

export interface BrnMenuRunItem {
	readonly element: HTMLElement;
	unhighlighted(cause: BrnUnhighlightCause): void;
	rested(): void;
	abandoned(): void;
}

export type BrnMenuTimerStart<Item> = Extract<BrnMenuCommand<Item>, { type: 'start-timer' }>;

export interface BrnMenuTimeCommand<Item> {
	readonly type: 'after-delay';
	readonly delay: BrnMs;
	readonly token: BrnMenuTimerStart<Item>;
}

export interface BrnMenuRunTarget<Item extends BrnMenuRunItem> {
	readonly injector: Injector;
	readonly destroyRef: DestroyRef;
	readonly time: BrnTimeExecutor<BrnMenuTimeCommand<Item>>;
	content(): HTMLElement | null;
	isOpen(): boolean;
	entries(): readonly BrnMenuEntry<Item>[];
	filtered(command: BrnMenuFilterCommand<Item>): void;
	focusInput(): void;
	inputFocused(): boolean;
	writeInput(): void;
	readItems(): void;
	send(event: BrnMenuEvent<Item>): void;
}

function focusItem<Item extends BrnMenuRunItem>(
	command: Extract<BrnMenuCommand<Item>, { type: 'focus-item' }>,
	target: BrnMenuRunTarget<Item>,
): void {
	const element = command.item.element;
	switch (command.scroll) {
		case 'reveal': {
			element.focus({ preventScroll: true });
			brnRevealInList(target.content(), element);
			return;
		}
		case 'none': {
			element.focus({ preventScroll: true });
			return;
		}
	}
}

function renderedFocus(popup: HTMLElement | null): BrnMenuRenderedFocus {
	return popup?.contains(popup.ownerDocument.activeElement) === true ? 'inside' : 'outside';
}

export function brnMenuTimerEnded<Item extends BrnMenuRunItem>(
	ended: BrnTimeEnded<BrnMenuTimeCommand<Item>>,
	target: BrnMenuRunTarget<Item>,
): void {
	const started = ended.token;
	switch (started.timer) {
		case 'grace-rest': {
			target.send({ type: 'rest-elapsed', item: started.item });
			return;
		}
		case 'grace-idle': {
			target.send({ type: 'idle-elapsed' });
			return;
		}
	}
}

export function brnRunMenuCommand<Item extends BrnMenuRunItem>(
	command: BrnMenuCommand<Item>,
	target: BrnMenuRunTarget<Item>,
): void {
	switch (command.type) {
		case 'focus-item': {
			focusItem(command, target);
			return;
		}
		case 'filter': {
			target.filtered(command.command);
			return;
		}
		case 'return-focus': {
			target.focusInput();
			target.send({ type: 'input-focus-returned' });
			return;
		}
		case 'write-input': {
			target.writeInput();
			return;
		}
		case 'read-items': {
			target.readItems();
			return;
		}
		case 'await-items': {
			if (target.destroyRef.destroyed) return;
			afterNextRender(
				() => {
					target.send({ type: 'items-settled' });
				},
				{ injector: target.injector },
			);
			return;
		}
		case 'items-unhighlighted': {
			for (const item of command.items) item.unhighlighted(command.cause);
			return;
		}
		case 'focus-popup': {
			target.content()?.focus({ preventScroll: true });
			return;
		}
		case 'await-input-return': {
			if (target.destroyRef.destroyed) return;
			afterNextRender(
				{
					read: () => {
						target.send({ type: 'input-return-rendered', inputFocused: target.inputFocused() });
					},
				},
				{ injector: target.injector },
			);
			return;
		}
		case 'reannounce-input': {
			target.content()?.focus({ preventScroll: true });
			target.focusInput();
			target.send({ type: 'input-focus-returned' });
			return;
		}
		case 'await-render': {
			if (target.destroyRef.destroyed) return;
			afterNextRender(
				{
					read: () => {
						target.send({
							type: 'rendered',
							open: target.isOpen(),
							focus: renderedFocus(target.content()),
							entries: target.entries(),
						});
					},
				},
				{ injector: target.injector },
			);
			return;
		}
		case 'item-rested': {
			command.item.rested();
			return;
		}
		case 'item-abandoned': {
			command.item.abandoned();
			return;
		}
		case 'start-timer': {
			target.time.run({ type: 'after-delay', delay: command.ms, token: command });
			return;
		}
		case 'cancel-timer': {
			target.time.cancelAll();
			return;
		}
	}
}

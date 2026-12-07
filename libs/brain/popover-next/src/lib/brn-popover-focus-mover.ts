import { type Injector, afterNextRender } from '@angular/core';
import type { BrnFinalFocus, BrnInitialFocus } from './brn-popover-api';
import { brnTabbables } from './brn-popover-tabbables';
import type { BrnFocusTarget, BrnPopoverInput, BrnPopoverReason, BrnTriggerId } from './model/brn-popover-model';
import type { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';

export interface BrnFocusHost {
	readonly injector: Injector;
	readonly document: Document;
	readonly tree: BrnOverlayTree;
	content(): HTMLElement | null;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
	finalFocus(): BrnFinalFocus;
	initialFocus?(): BrnInitialFocus;
}

type BrnPopupFocusTarget = 'popup-initial' | 'popup-first' | 'popup-last';

function popupElement(content: HTMLElement, target: BrnPopupFocusTarget, input: BrnPopoverInput | null): HTMLElement {
	const inside = brnTabbables(content);
	switch (target) {
		case 'popup-first': {
			return inside[0] ?? content;
		}
		case 'popup-last': {
			return inside.at(-1) ?? content;
		}
		case 'popup-initial': {
			if (input === 'touch') return content;
			return content.querySelector<HTMLElement>('[autofocus]') ?? inside[0] ?? content;
		}
	}
}

export class BrnFocusMover {
	private _beforeOpen: readonly HTMLElement[] = [];

	constructor(private readonly _host: BrnFocusHost) {}

	remember(): void {
		const active = this._host.document.activeElement;
		this._beforeOpen = active instanceof HTMLElement ? [active, ...this._host.tree.openersOf(active)] : [];
	}

	opener(): HTMLElement | null {
		return this._beforeOpen[0] ?? null;
	}

	move(target: BrnFocusTarget, trigger: BrnTriggerId | null, input: BrnPopoverInput | null): void {
		afterNextRender(
			{
				write: () => {
					this._focusNow(target, trigger, input);
				},
			},
			{ injector: this._host.injector },
		);
	}

	moveFinal(reason: BrnPopoverReason, trigger: BrnTriggerId | null): void {
		const value = this._host.finalFocus();
		const picked = typeof value === 'function' ? value(reason) : value;
		const target = typeof value === 'function' && picked === null ? true : picked;
		if (target === true) {
			this.move('trigger', trigger, null);
			return;
		}
		if (!(target instanceof HTMLElement)) return;
		afterNextRender(
			{
				write: () => {
					target.focus();
				},
			},
			{ injector: this._host.injector },
		);
	}

	private _focusNow(target: BrnFocusTarget, trigger: BrnTriggerId | null, input: BrnPopoverInput | null): void {
		const triggerElement = this._host.triggerElement(trigger);
		switch (target) {
			case 'popup-initial':
			case 'popup-first':
			case 'popup-last': {
				this._focusPopup(target, input);
				return;
			}
			case 'trigger': {
				(triggerElement?.isConnected ? triggerElement : this._connectedBeforeOpen())?.focus();
				return;
			}
			case 'before-open': {
				(this._connectedBeforeOpen() ?? triggerElement)?.focus();
				return;
			}
			case 'after-trigger':
			case 'before-trigger': {
				this._focusBeside(triggerElement, target === 'after-trigger' ? 1 : -1);
				return;
			}
		}
	}

	private _connectedBeforeOpen(): HTMLElement | null {
		return this._beforeOpen.find((element) => element.isConnected) ?? null;
	}

	private _focusPopup(target: BrnPopupFocusTarget, input: BrnPopoverInput | null): void {
		const content = this._host.content();
		if (content === null) return;
		if (target === 'popup-initial' && content.contains(this._host.document.activeElement)) return;
		const asked = target === 'popup-initial' ? this._initialFocus(input) : true;
		if (asked === false) return;
		(asked === true ? popupElement(content, target, input) : asked).focus({ preventScroll: true });
	}

	private _initialFocus(input: BrnPopoverInput | null): HTMLElement | boolean {
		const value = this._host.initialFocus?.() ?? true;
		if (typeof value !== 'function') return value;
		const picked = value(input);
		if (picked === undefined) return false;
		return picked ?? true;
	}

	private _focusBeside(trigger: HTMLElement | null, step: 1 | -1): void {
		if (trigger === null) return;
		const content = this._host.content();
		const order = brnTabbables(this._host.document).filter((element) => !content?.contains(element));
		const index = order.indexOf(trigger);
		order[index + step]?.focus();
	}
}

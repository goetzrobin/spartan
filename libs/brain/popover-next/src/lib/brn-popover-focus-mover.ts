import { type Injector, afterNextRender, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnFinalFocus, BrnInitialFocus } from './brn-popover-api';
import { brnTabbables } from './brn-popover-tabbables';
import type { BrnCloseType } from './model/brn-popover-close-type';
import type { BrnFocusable, BrnPressedControl } from './model/brn-popover-focus-model';
import type {
	BrnFocusTarget,
	BrnFocusWhen,
	BrnInputSource,
	BrnPopoverChangeReason,
	BrnPopoverCommand,
	BrnPopoverInput,
	BrnTriggerGesture,
	BrnTriggerId,
} from './model/brn-popover-model';
import { brnByTouch } from './model/brn-popover-owner';
import {
	BRN_NO_RETURN_TARGET,
	type BrnReturnTarget,
	type BrnReturnTargetEvent,
	brnReturnElement,
	nextBrnReturnTarget,
} from './model/brn-popover-return-target';

export interface BrnFocusHost {
	readonly injector: Injector;
	readonly document: Document;
	content(): HTMLElement | null;
	returnTarget(): HTMLElement | null;
	heldFocus(): HTMLElement | null;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
	finalFocus(): BrnFinalFocus;
	initialFocus?(): BrnInitialFocus;
}

type BrnPopupFocusTarget = 'popup-initial' | 'popup-first' | 'popup-last';

function gestureInput(gesture: BrnTriggerGesture): BrnPopoverInput {
	switch (gesture.kind) {
		case 'press': {
			return gesture.input;
		}
		case 'hover': {
			return gesture.via;
		}
	}
}

function sourceInput(source: BrnInputSource | null): BrnPopoverInput | null {
	if (source === null) return null;
	switch (source.kind) {
		case 'trigger': {
			return gestureInput(source.gesture);
		}
		case 'area': {
			return source.input;
		}
		case 'tab': {
			return 'keyboard';
		}
	}
}

function popupElement(content: HTMLElement, target: BrnPopupFocusTarget, source: BrnInputSource | null): HTMLElement {
	const inside = brnTabbables(content);
	switch (target) {
		case 'popup-first': {
			return inside[0] ?? content;
		}
		case 'popup-last': {
			return inside.at(-1) ?? content;
		}
		case 'popup-initial': {
			if (brnByTouch(source)) return content;
			return content.querySelector<HTMLElement>('[autofocus]') ?? inside[0] ?? content;
		}
	}
}

export class BrnFocusMover {
	private readonly _returnTo = brnProgram<BrnReturnTarget<HTMLElement>, BrnReturnTargetEvent<HTMLElement>, never, null>(
		{ initial: BRN_NO_RETURN_TARGET, update: nextBrnReturnTarget, run: () => undefined },
	);

	constructor(private readonly _host: BrnFocusHost) {}

	public remember(): void {
		const document = this._host.document;
		const active = document.activeElement;
		const lostToBody = active === null || active === document.body;
		const element = (lostToBody ? this._host.heldFocus() : null) ?? (active instanceof HTMLElement ? active : null);
		this._returnTo.send({ type: 'focus-seen-at-open', element });
	}

	public rememberPressed(pressed: BrnPressedControl): void {
		if (pressed.kind === 'control') {
			const element = pressed.element instanceof HTMLElement ? pressed.element : null;
			this._returnTo.send({ type: 'focus-seen-at-press', element });
			return;
		}
		const body = this._host.document.body;
		const active = this._activeElement();
		const outside = active instanceof HTMLElement && active !== body && this._host.content()?.contains(active) !== true;
		this._returnTo.send({ type: 'focus-seen-at-press', element: outside ? active : body });
	}

	public beforeOpen(): HTMLElement | null {
		return brnReturnElement(untracked(this._returnTo.state));
	}

	run(command: Extract<BrnPopoverCommand, { type: 'focus' }>): void {
		if (command.target === 'pressed-control') {
			this.moveToControl(command.control);
			return;
		}
		this.move(command.target, command.when, command.trigger, command.source);
	}

	move(target: BrnFocusTarget, when: BrnFocusWhen, trigger: BrnTriggerId | null, source: BrnInputSource | null): void {
		afterNextRender(
			{
				write: () => {
					if (when === 'lost' && !this._focusLost()) return;
					this._focusNow(target, trigger, source);
				},
			},
			{ injector: this._host.injector },
		);
	}

	moveToControl(control: BrnFocusable): void {
		afterNextRender(
			{
				write: () => {
					if (control instanceof HTMLElement && control !== this._activeElement() && this._focusLost()) control.focus();
				},
			},
			{ injector: this._host.injector },
		);
	}

	moveFinal(reason: BrnPopoverChangeReason, closeType: BrnCloseType, trigger: BrnTriggerId | null): void {
		const value = this._host.finalFocus();
		const picked = typeof value === 'function' ? value(reason, closeType ?? '') : value;
		const target = typeof value === 'function' && picked === null ? true : picked;
		if (target === true) {
			this.move('trigger', 'always', trigger, null);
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

	private _activeElement(): Element | null {
		let active = this._host.document.activeElement;
		while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
		return active;
	}

	private _focusLost(): boolean {
		const active = this._activeElement();
		return active === null || active === this._host.document.body || this._host.content()?.contains(active) === true;
	}

	private _focusNow(target: BrnFocusTarget, trigger: BrnTriggerId | null, source: BrnInputSource | null): void {
		const triggerElement = this._host.triggerElement(trigger);
		switch (target) {
			case 'popup-initial':
			case 'popup-first':
			case 'popup-last': {
				this._focusPopup(target, source);
				return;
			}
			case 'trigger': {
				(triggerElement?.isConnected ? triggerElement : this._returnTarget())?.focus();
				return;
			}
			case 'before-open': {
				(this._focusedBeforeOpen() ?? triggerElement)?.focus();
				return;
			}
			case 'after-trigger':
			case 'before-trigger': {
				this._focusBeside(triggerElement, target === 'after-trigger' ? 1 : -1);
				return;
			}
		}
	}

	private _focusedBeforeOpen(): HTMLElement | null {
		const before = this._returnTarget();
		switch (untracked(this._returnTo.state).seen) {
			case 'at-press': {
				return before;
			}
			case 'nothing':
			case 'at-open': {
				return before === this._host.document.body ? null : before;
			}
		}
	}

	private _returnTarget(): HTMLElement | null {
		const before = this.beforeOpen();
		return before?.isConnected ? before : this._host.returnTarget();
	}

	private _focusPopup(target: BrnPopupFocusTarget, source: BrnInputSource | null): void {
		const content = this._host.content();
		if (content === null) return;
		if (target === 'popup-initial' && content.contains(this._host.document.activeElement)) return;
		const asked = target === 'popup-initial' ? this._initialFocus(source) : true;
		if (asked === false) return;
		(asked === true ? popupElement(content, target, source) : asked).focus({ preventScroll: true });
	}

	private _initialFocus(source: BrnInputSource | null): HTMLElement | boolean {
		const value = this._host.initialFocus?.() ?? true;
		if (typeof value !== 'function') return value;
		const picked = value(sourceInput(source));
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

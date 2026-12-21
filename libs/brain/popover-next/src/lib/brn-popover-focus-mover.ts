import { afterNextRender, DestroyRef, type Injector, NgZone, untracked } from '@angular/core';
import { brnProgram, type BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';
import type { BrnFinalFocus, BrnInitialFocus } from './brn-popover-api';
import {
	type BrnPopupFocusTarget,
	firstTabbable,
	popupElement,
	returnFocusOptions,
	sourceInput,
} from './brn-popover-focus-targets';
import { brnTabbables } from './brn-popover-tabbables';
import type { BrnFocusable, BrnFocusRing, BrnPressedControl } from './model/brn-popover-focus-model';
import type { BrnFocusTarget, BrnInputSource, BrnPopoverCommand, BrnTriggerId } from './model/brn-popover-model';
import {
	BRN_NO_RETURN_TARGET,
	brnReturnElement,
	type BrnReturnTarget,
	type BrnReturnTargetEvent,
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
	isOpen(): boolean;
}

type BrnTargetFocusCommand = Extract<BrnPopoverCommand, { type: 'focus'; target: BrnFocusTarget }>;

type BrnFocusFrame = Extract<BrnTimeCommand<BrnTargetFocusCommand>, { type: 'after-frame' }>;

export class BrnFocusMover {
	private readonly _returnTo = brnProgram<BrnReturnTarget<HTMLElement>, BrnReturnTargetEvent<HTMLElement>, never, null>(
		{ initial: BRN_NO_RETURN_TARGET, update: nextBrnReturnTarget, run: () => undefined },
	);

	private readonly _frames: BrnTimeExecutor<BrnFocusFrame>;

	constructor(private readonly _host: BrnFocusHost) {
		this._frames = new BrnTimeExecutor<BrnFocusFrame>({
			destroyRef: _host.injector.get(DestroyRef),
			zone: _host.injector.get(NgZone),
			finished: ({ token, outcome }) => {
				if (outcome !== 'completed' || !_host.isOpen()) return;
				if (token.when === 'next-frame-if-dropped' && !this._focusDropped()) return;
				this._focusNow(token.target, token.trigger, token.source, token.ring);
			},
		});
	}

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
		this.move(command);
	}

	move(command: BrnTargetFocusCommand): void {
		const { target, when, trigger, source, ring } = command;
		afterNextRender(
			{
				write: () => {
					switch (when) {
						case 'next-frame':
						case 'next-frame-if-dropped': {
							this._frames.run({ type: 'after-frame', token: command });
							return;
						}
						case 'lost': {
							if (this._focusLost()) this._focusNow(target, trigger, source, ring);
							return;
						}
						case 'always': {
							this._focusNow(target, trigger, source, ring);
							return;
						}
					}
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

	moveFinal(command: Extract<BrnPopoverCommand, { type: 'focus-final' }>): void {
		const { reason, closeType, trigger, ring } = command;
		const value = this._host.finalFocus();
		const picked = typeof value === 'function' ? value(reason, closeType ?? '') : value;
		const target = typeof value === 'function' && picked === null ? true : picked;
		if (target === true) {
			this.move({ type: 'focus', target: 'trigger', when: 'always', trigger, source: null, ring });
			return;
		}
		if (!(target instanceof HTMLElement)) return;
		afterNextRender(
			{
				write: () => {
					firstTabbable(target).focus(returnFocusOptions(ring));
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

	private _focusDropped(): boolean {
		const active = this._activeElement();
		return active === null || active === this._host.document.body;
	}

	private _focusLost(): boolean {
		const active = this._activeElement();
		return active === null || active === this._host.document.body || this._host.content()?.contains(active) === true;
	}

	private _focusNow(
		target: BrnFocusTarget,
		trigger: BrnTriggerId | null,
		source: BrnInputSource | null,
		ring: BrnFocusRing,
	): void {
		const triggerElement = this._host.triggerElement(trigger);
		switch (target) {
			case 'popup':
			case 'popup-initial':
			case 'popup-first':
			case 'popup-last': {
				this._focusPopup(target, source);
				return;
			}
			case 'trigger': {
				(triggerElement?.isConnected ? triggerElement : this._returnTarget())?.focus(returnFocusOptions(ring));
				return;
			}
			case 'before-open': {
				(this._focusedBeforeOpen() ?? triggerElement)?.focus(returnFocusOptions(ring));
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

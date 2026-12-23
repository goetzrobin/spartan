import { afterNextRender, DestroyRef, type Injector, NgZone, untracked } from '@angular/core';
import { brnProgram, type BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { type BrnActiveFocus, brnActiveFocus, brnDeepActiveElement, brnFocusFree } from './brn-popover-active-focus';
import type { BrnFinalFocus, BrnInitialFocus } from './brn-popover-api';
import {
	firstTabbable,
	popupElement,
	recoveredElement,
	returnFocusOptions,
	sourceInput,
} from './brn-popover-focus-targets';
import { brnTabbableBeside } from './brn-popover-tabbables';
import type {
	BrnFinalFocusWhen,
	BrnFocusable,
	BrnFocusRing,
	BrnPopupFocus,
	BrnPressedControl,
	BrnTargetFocus,
} from './model/brn-popover-focus-model';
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
}

type BrnTargetFocusCommand = Extract<BrnPopoverCommand, { type: 'focus'; target: BrnFocusTarget }>;

type BrnFocusFrame = Extract<BrnTimeCommand<BrnTargetFocusCommand>, { type: 'after-frame' }>;

type BrnRenderedFocus =
	| { readonly kind: 'target'; readonly when: BrnFinalFocusWhen; readonly command: BrnTargetFocusCommand }
	| { readonly kind: 'element'; readonly element: HTMLElement; readonly ring: BrnFocusRing };

type BrnTriggerReturn = Extract<BrnTargetFocus, { target: 'trigger' | 'before-open' }>;

type BrnFinalFocusFrame = Extract<BrnTimeCommand<BrnRenderedFocus>, { type: 'after-frame' }>;

export class BrnFocusMover {
	private readonly _returnTo = brnProgram<BrnReturnTarget<HTMLElement>, BrnReturnTargetEvent<HTMLElement>, never, null>(
		{ initial: BRN_NO_RETURN_TARGET, update: nextBrnReturnTarget, run: () => undefined },
	);

	private readonly _frames: BrnTimeExecutor<BrnFocusFrame>;
	private readonly _finalFrames: BrnTimeExecutor<BrnFinalFocusFrame>;

	constructor(private readonly _host: BrnFocusHost) {
		this._frames = new BrnTimeExecutor<BrnFocusFrame>({
			destroyRef: _host.injector.get(DestroyRef),
			zone: _host.injector.get(NgZone),
			finished: ({ token, outcome }) => {
				if (outcome !== 'completed') return;
				if (token.when === 'next-frame-if-dropped' && this._activeFocus() !== 'dropped') return;
				this._focusNow(token);
			},
		});
		this._finalFrames = new BrnTimeExecutor<BrnFinalFocusFrame>({
			destroyRef: _host.injector.get(DestroyRef),
			zone: _host.injector.get(NgZone),
			finished: ({ token, outcome }) => {
				if (outcome === 'completed') this._afterRender(token);
			},
		});
	}

	public remember(): void {
		const active = this._host.document.activeElement;
		const dropped = brnActiveFocus(this._host.document, null) === 'dropped';
		const element = (dropped ? this._host.heldFocus() : null) ?? (active instanceof HTMLElement ? active : null);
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

	public cancelFrames(): void {
		this._frames.cancelAll();
		this._finalFrames.cancelAll();
	}

	public beforeOpen(): HTMLElement | null {
		return brnReturnElement(untracked(this._returnTo.state));
	}

	run(command: Extract<BrnPopoverCommand, { type: 'focus' }>): void {
		this._finalFrames.cancelAll();
		if (command.target === 'pressed-control') {
			this.moveToControl(command.control);
			return;
		}
		if (command.target === 'popup-now') {
			this._host.content()?.focus({ preventScroll: true });
			return;
		}
		if (command.target === 'recovered') {
			this._recover(command.lastTabbable);
			return;
		}
		this.move(command);
	}

	move(command: BrnTargetFocusCommand): void {
		switch (command.when) {
			case 'next-frame-if-dropped': {
				this._frames.run({ type: 'after-frame', token: command });
				return;
			}
			case 'next-frame-if-lost': {
				this._afterFrame({ kind: 'target', when: 'lost', command });
				return;
			}
			case 'always':
			case 'lost': {
				this._afterRender({ kind: 'target', when: command.when, command });
				return;
			}
		}
	}

	moveToControl(control: BrnFocusable): void {
		afterNextRender(
			{
				write: () => {
					if (control instanceof HTMLElement && control !== this._activeElement() && brnFocusFree(this._activeFocus()))
						control.focus();
				},
			},
			{ injector: this._host.injector },
		);
	}

	moveFinal(command: Extract<BrnPopoverCommand, { type: 'focus-final' | 'focus-final-after-press' }>): void {
		const { reason, closeType, trigger, ring } = command;
		const value = this._host.finalFocus();
		const picked = typeof value === 'function' ? value(reason, closeType ?? '') : value;
		const target = typeof value === 'function' && picked === null ? true : picked;
		const focus = this._finalTarget(target, { target: 'trigger', when: 'always', trigger, source: null, ring });
		if (focus === null) return;
		if (command.type === 'focus-final-after-press') this._afterFrame(focus);
		else this._afterRender(focus);
	}

	private _finalTarget(
		target: HTMLElement | boolean | null | undefined | void,
		toTrigger: BrnTriggerReturn,
	): BrnRenderedFocus | null {
		if (target === true) return { kind: 'target', when: 'always', command: { type: 'focus', ...toTrigger } };
		return target instanceof HTMLElement ? { kind: 'element', element: target, ring: toTrigger.ring } : null;
	}

	private _afterFrame(focus: BrnRenderedFocus): void {
		this._finalFrames.run({ type: 'after-frame', token: focus });
	}

	private _afterRender(focus: BrnRenderedFocus): void {
		afterNextRender(
			{
				write: () => {
					this._focusRendered(focus);
				},
			},
			{ injector: this._host.injector },
		);
	}

	private _focusRendered(focus: BrnRenderedFocus): void {
		switch (focus.kind) {
			case 'target': {
				if (focus.when === 'always' || brnFocusFree(this._activeFocus())) this._focusNow(focus.command);
				return;
			}
			case 'element': {
				firstTabbable(focus.element).focus(returnFocusOptions(focus.ring));
				return;
			}
		}
	}

	private _recover(lastTabbable: BrnFocusable | null): void {
		const content = this._host.content();
		if (content !== null) recoveredElement(content, lastTabbable).focus({ preventScroll: true });
	}

	private _activeElement(): Element | null {
		return brnDeepActiveElement(this._host.document);
	}

	private _activeFocus(): BrnActiveFocus {
		return brnActiveFocus(this._host.document, this._host.content());
	}

	private _focusNow(command: BrnTargetFocusCommand): void {
		const triggerElement = this._host.triggerElement(command.trigger);
		switch (command.target) {
			case 'popup':
			case 'popup-initial':
			case 'popup-first':
			case 'popup-last': {
				this._focusPopup(command.target, command.source);
				return;
			}
			case 'trigger': {
				const target = triggerElement?.isConnected ? triggerElement : this._returnTarget();
				target?.focus(returnFocusOptions(command.ring));
				return;
			}
			case 'before-open': {
				(this._focusedBeforeOpen() ?? triggerElement)?.focus(returnFocusOptions(command.ring));
				return;
			}
			case 'after-trigger':
			case 'before-trigger': {
				this._focusBeside(triggerElement, command.target === 'after-trigger' ? 1 : -1);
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

	private _focusPopup(target: BrnPopupFocus, source: BrnInputSource | null): void {
		const content = this._host.content();
		if (content === null) return;
		if (target === 'popup-initial' && this._activeFocus() === 'inside') return;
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
		brnTabbableBeside(trigger, step, this._host.content())?.focus();
	}
}

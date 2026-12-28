import { DestroyRef, type Injector, NgZone, untracked } from '@angular/core';
import { brnProgram, type BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { type BrnActiveFocus, brnActiveFocus, brnDeepActiveElement, brnFocusFree } from './brn-popover-active-focus';
import { BrnPopoverAfterRender } from './brn-popover-after-render';
import type { BrnFinalFocus, BrnInitialFocus } from './brn-popover-api';
import { BrnPopoverEnteringFocus } from './brn-popover-entering-focus';
import {
	firstTabbable,
	popupElement,
	recoveredElement,
	returnFocusOptions,
	sourceInput,
} from './brn-popover-focus-targets';
import {
	type BrnFocusReturn,
	type BrnOpenerReturn,
	type BrnOwedFocusOwner,
	BrnPopoverOwedFocus,
} from './brn-popover-owed-focus';
import { brnTabbableBeside } from './brn-popover-tabbables';
import {
	type BrnFinalFocusWhen,
	type BrnFocusable,
	brnFocusEntersPopup,
	type BrnPopupFocus,
	type BrnPressedControl,
	type BrnReturnMove,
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

type BrnEnteringFocus = BrnTargetFocusCommand & { readonly when: BrnFinalFocusWhen };

type BrnFocusFrame = Extract<BrnTimeCommand<BrnTargetFocusCommand>, { type: 'after-frame' }>;

export class BrnFocusMover implements BrnOwedFocusOwner {
	private readonly _returnTo = brnProgram<BrnReturnTarget<HTMLElement>, BrnReturnTargetEvent<HTMLElement>, never, null>(
		{ initial: BRN_NO_RETURN_TARGET, update: nextBrnReturnTarget, run: () => undefined },
	);

	private readonly _frames: BrnTimeExecutor<BrnFocusFrame>;
	private readonly _owed: BrnPopoverOwedFocus;
	private readonly _render: BrnPopoverAfterRender;
	private readonly _entering: BrnPopoverEnteringFocus<BrnEnteringFocus>;

	constructor(private readonly _host: BrnFocusHost) {
		this._owed = _host.injector.get(BrnPopoverOwedFocus);
		this._render = new BrnPopoverAfterRender(_host.injector);
		this._entering = new BrnPopoverEnteringFocus(this._render, (command) => {
			this._focusWhen(command, command.when);
		});
		this._frames = new BrnTimeExecutor<BrnFocusFrame>({
			destroyRef: _host.injector.get(DestroyRef),
			zone: _host.injector.get(NgZone),
			finished: ({ token, outcome }) => {
				if (outcome !== 'completed') return;
				if (token.when === 'next-frame-if-dropped' && this._activeFocus() !== 'dropped') return;
				this._focusNow(token);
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

	public withdraw(command: Extract<BrnPopoverCommand, { type: 'withdraw-owed-focus' | 'cancel-focus-frame' }>): void {
		if (command.type === 'cancel-focus-frame') {
			this._frames.cancelAll();
			this._entering.popupClosed();
		}
		this._owed.withdraw(this);
	}

	public beforeOpen(): HTMLElement | null {
		return brnReturnElement(untracked(this._returnTo.state));
	}

	run(command: Extract<BrnPopoverCommand, { type: 'focus' }>): void {
		this._owed.withdraw(this);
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
		if (command.when === 'next-frame-if-dropped') {
			this._frames.run({ type: 'after-frame', token: command });
			return;
		}
		if (command.when === 'next-frame-if-lost') {
			this._owe(command, 'lost');
			return;
		}
		const when = command.when;
		if (brnFocusEntersPopup(command.target)) {
			this._entering.ask({ ...command, when });
			return;
		}
		this._render.write(() => {
			this._focusWhen(command, when);
		});
	}

	moveToControl(control: BrnFocusable): void {
		this._render.write(() => {
			if (control instanceof HTMLElement && control !== this._activeElement() && brnFocusFree(this._activeFocus()))
				control.focus();
		});
	}

	moveFinal(command: Extract<BrnPopoverCommand, { type: 'focus-final' | 'focus-final-after-press' }>): void {
		const { reason, closeType, trigger, ring } = command;
		const afterPress = command.type === 'focus-final-after-press';
		const value = this._host.finalFocus();
		const picked = typeof value === 'function' ? value(reason, closeType ?? '') : value;
		const target = typeof value === 'function' && picked === null ? true : picked;
		if (target === true) {
			const toTrigger = { target: 'trigger', when: 'always', trigger, source: null, ring } as const;
			if (afterPress) this._owe(toTrigger, 'always');
			else this.move({ type: 'focus', ...toTrigger });
			return;
		}
		if (!(target instanceof HTMLElement)) return;
		if (afterPress) {
			this._oweTo({ kind: 'within', element: target }, 'always', ring);
			return;
		}
		this._render.write(() => {
			firstTabbable(target).focus(returnFocusOptions(ring));
		});
	}

	public openers(to: BrnOpenerReturn): readonly (HTMLElement | null)[] {
		const now = this._host.triggerElement(to.trigger);
		switch (to.kind) {
			case 'trigger': {
				return [now, to.seenTrigger, this._returnTarget(), to.seenBefore];
			}
			case 'before-open': {
				return [this._focusedBeforeOpen(), now, to.seenTrigger];
			}
		}
	}

	private _owe({ target, trigger, ring }: BrnReturnMove, when: BrnFinalFocusWhen): void {
		const seenTrigger = this._host.triggerElement(trigger);
		switch (target) {
			case 'trigger': {
				this._oweTo({ kind: target, trigger, seenTrigger, seenBefore: this._returnTarget() }, when, ring);
				return;
			}
			case 'before-open': {
				this._oweTo({ kind: target, trigger, seenTrigger }, when, ring);
				return;
			}
		}
	}

	private _oweTo(to: BrnFocusReturn['to'], when: BrnFinalFocusWhen, ring: BrnFocusReturn['ring']): void {
		this._owed.owe(this, { to, when, ring, popup: this._host.content() });
	}

	private _recover(lastTabbable: BrnFocusable | null): void {
		const content = this._host.content();
		if (content !== null) recoveredElement(content, lastTabbable).focus({ preventScroll: true });
	}

	private _focusWhen(command: BrnTargetFocusCommand, when: BrnFinalFocusWhen): void {
		switch (when) {
			case 'always': {
				this._focusNow(command);
				return;
			}
			case 'lost': {
				if (brnFocusFree(this._activeFocus())) this._focusNow(command);
				return;
			}
		}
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
		if (target !== 'popup-initial') {
			popupElement(content, target, source).focus({ preventScroll: true });
			return;
		}
		if (this._activeFocus() === 'inside') return;
		const asked = this._initialFocus(source);
		if (asked === false) return;
		const element = asked === true ? popupElement(content, target, source) : asked;
		element.focus({ preventScroll: true });
		if (this._activeElement() === element) this._owed.moved();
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

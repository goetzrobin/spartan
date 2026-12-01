import { type Injector, NgZone, afterNextRender } from '@angular/core';
import { brnTabbables } from './brn-popover-tabbables';
import type {
	BrnFocusTarget,
	BrnHoverTimer,
	BrnPopoverCommand,
	BrnPopoverEvent,
	BrnPopoverInput,
	BrnTriggerId,
} from './model/brn-popover-model';
import type { BrnOverlayRegistration, BrnOverlayTree } from './overlay-tree/brn-overlay-tree';

export interface BrnPopoverRunnerHost {
	readonly injector: Injector;
	readonly document: Document;
	readonly tree: BrnOverlayTree;
	content(): HTMLElement | null;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
	triggerElements(): readonly HTMLElement[];
	mountView(): void;
	unmountView(): void;
	startPositioning(anchor: HTMLElement | null): void;
	stopPositioning(): void;
	closesOnScroll(): boolean;
	emit(event: BrnPopoverEvent): void;
	completeChange(open: boolean): void;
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

export class BrnPopoverRunner {
	private _focusBeforeOpen: HTMLElement | null = null;
	private _leaveTree: (() => void) | null = null;
	private _scrollLocked: string | null = null;
	private _madeInert: Element[] = [];
	private _unwatchScroll: (() => void) | null = null;
	private readonly _timers = new Map<BrnHoverTimer, ReturnType<typeof setTimeout>>();

	constructor(private readonly _host: BrnPopoverRunnerHost) {}

	run(commands: readonly BrnPopoverCommand[]): void {
		for (const command of commands) this._runOne(command);
	}

	private _runOne(command: BrnPopoverCommand): void {
		switch (command.type) {
			case 'mount-view': {
				this._rememberFocus();
				this._host.mountView();
				return;
			}
			case 'show-view': {
				this._rememberFocus();
				this._setHidden(false);
				return;
			}
			case 'hide-view': {
				this._setHidden(true);
				return;
			}
			case 'unmount-view': {
				this._host.unmountView();
				return;
			}
			case 'focus': {
				this._focus(command.target, command.trigger, command.input);
				return;
			}
			case 'lock-scroll': {
				this._lockScroll();
				return;
			}
			case 'unlock-scroll': {
				this._unlockScroll();
				return;
			}
			case 'start-timer': {
				this._cancelTimer(command.timer);
				const { timer, trigger } = command;
				const elapsed = () => {
					this._timers.delete(timer);
					this._host.emit({ type: 'timer-elapsed', timer, trigger });
				};
				this._host.injector.get(NgZone).runOutsideAngular(() => {
					this._timers.set(timer, setTimeout(elapsed, command.ms));
				});
				return;
			}
			case 'cancel-timer': {
				this._cancelTimer(command.timer);
				return;
			}
			case 'make-outside-inert': {
				this._makeOutsideInert();
				return;
			}
			case 'restore-outside': {
				this._restoreOutside();
				return;
			}
			case 'start-positioning': {
				this._host.startPositioning(this._host.triggerElement(command.anchor));
				this._watchScroll();
				return;
			}
			case 'stop-positioning': {
				this._host.stopPositioning();
				this._stopWatchingScroll();
				return;
			}
			case 'enter-tree': {
				this._enterTree();
				return;
			}
			case 'leave-tree': {
				this._leave();
				return;
			}
			case 'emit-change-complete': {
				this._host.completeChange(command.open);
				return;
			}
		}
	}

	private _rememberFocus(): void {
		const active = this._host.document.activeElement;
		this._focusBeforeOpen = active instanceof HTMLElement ? active : null;
	}

	private _setHidden(hidden: boolean): void {
		const content = this._host.content();
		if (content !== null) content.hidden = hidden;
	}

	private _leave(): void {
		this._leaveTree?.();
		this._leaveTree = null;
	}

	private _enterTree(): void {
		if (this._leaveTree !== null) return;
		const registration: BrnOverlayRegistration = {
			elements: () => {
				const content = this._host.content();
				return content === null ? this._host.triggerElements() : [content, ...this._host.triggerElements()];
			},
			onOutsidePress: (press) => {
				this._host.emit({ type: 'outside-press', onFocusable: press.onFocusable });
			},
			onEscape: () => {
				this._host.emit({ type: 'escape-key' });
			},
			onFocusOut: () => {
				this._host.emit({ type: 'focus-out' });
			},
		};
		this._leaveTree = this._host.tree.register(registration);
	}

	private _watchScroll(): void {
		if (this._unwatchScroll !== null || !this._host.closesOnScroll()) return;
		const document = this._host.document;
		const view = document.defaultView;
		if (view === null) return;
		const onScroll = (event: Event) => {
			const content = this._host.content();
			if (content !== null && event.target instanceof Node && content.contains(event.target)) return;
			this._stopWatchingScroll();
			this._host.emit({ type: 'scroll' });
		};
		let frame = 0;
		this._host.injector.get(NgZone).runOutsideAngular(() => {
			frame = view.requestAnimationFrame(() => {
				document.addEventListener('scroll', onScroll, { capture: true, passive: true });
			});
		});
		this._unwatchScroll = () => {
			view.cancelAnimationFrame(frame);
			document.removeEventListener('scroll', onScroll, { capture: true });
		};
	}

	private _stopWatchingScroll(): void {
		this._unwatchScroll?.();
		this._unwatchScroll = null;
	}

	private _cancelTimer(timer: BrnHoverTimer): void {
		clearTimeout(this._timers.get(timer));
		this._timers.delete(timer);
	}

	private _makeOutsideInert(): void {
		const content = this._host.content();
		const body = this._host.document.body;
		if (content === null || this._madeInert.length > 0) return;
		let own: Element = content;
		while (own.parentElement !== null && own.parentElement !== body) own = own.parentElement;
		this._madeInert = Array.from(body.children).filter((child) => child !== own && !child.hasAttribute('inert'));
		for (const child of this._madeInert) child.setAttribute('inert', '');
	}

	private _restoreOutside(): void {
		for (const child of this._madeInert) child.removeAttribute('inert');
		this._madeInert = [];
	}

	private _lockScroll(): void {
		if (this._scrollLocked !== null) return;
		const root = this._host.document.documentElement;
		this._scrollLocked = root.style.overflow;
		root.style.overflow = 'hidden';
	}

	private _unlockScroll(): void {
		if (this._scrollLocked === null) return;
		this._host.document.documentElement.style.overflow = this._scrollLocked;
		this._scrollLocked = null;
	}

	private _focus(target: BrnFocusTarget, trigger: BrnTriggerId | null, input: BrnPopoverInput | null): void {
		afterNextRender(
			{
				write: () => {
					this._focusNow(target, trigger, input);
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
				triggerElement?.focus();
				return;
			}
			case 'before-open': {
				(this._focusBeforeOpen ?? triggerElement)?.focus();
				return;
			}
			case 'after-trigger':
			case 'before-trigger': {
				this._focusBeside(triggerElement, target === 'after-trigger' ? 1 : -1);
				return;
			}
		}
	}

	private _focusPopup(target: BrnPopupFocusTarget, input: BrnPopoverInput | null): void {
		const content = this._host.content();
		if (content === null) return;
		popupElement(content, target, input).focus({ preventScroll: true });
	}

	private _focusBeside(trigger: HTMLElement | null, step: 1 | -1): void {
		if (trigger === null) return;
		const content = this._host.content();
		const order = brnTabbables(this._host.document).filter((element) => !content?.contains(element));
		const index = order.indexOf(trigger);
		order[index + step]?.focus();
	}

	destroy(): void {
		this._leave();
		this._stopWatchingScroll();
		this._unlockScroll();
		this._restoreOutside();
		for (const timer of this._timers.keys()) this._cancelTimer(timer);
	}
}

import { type Injector, afterNextRender } from '@angular/core';
import type { BrnFocusTarget, BrnPopoverCommand, BrnTriggerId } from './model/brn-popover-model';
import type { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';

const TABBABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface BrnPopoverRunnerHost {
	readonly injector: Injector;
	readonly document: Document;
	readonly tree: BrnOverlayTree;
	content(): HTMLElement | null;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
	mountView(): void;
	unmountView(): void;
	startPositioning(anchor: HTMLElement | null): void;
	stopPositioning(): void;
	onOutsidePress(onFocusable: boolean): void;
	onEscape(): void;
	completeChange(open: boolean): void;
}

function tabbables(root: ParentNode): HTMLElement[] {
	return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
		(element) => !element.closest('[hidden], [inert]'),
	);
}

export class BrnPopoverRunner {
	private _focusBeforeOpen: HTMLElement | null = null;
	private _leaveTree: (() => void) | null = null;
	private _scrollLocked: string | null = null;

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
				this._focus(command.target, command.trigger);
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
			case 'start-positioning': {
				this._host.startPositioning(this._host.triggerElement(command.anchor));
				return;
			}
			case 'stop-positioning': {
				this._host.stopPositioning();
				return;
			}
			case 'enter-tree': {
				this._enterTree();
				return;
			}
			case 'leave-tree': {
				this._leaveTree?.();
				this._leaveTree = null;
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

	private _enterTree(): void {
		if (this._leaveTree !== null) return;
		this._leaveTree = this._host.tree.register({
			elements: () => {
				const content = this._host.content();
				const trigger = this._host.triggerElement(null);
				return [content, trigger].filter((element) => element !== null);
			},
			onOutsidePress: (press) => {
				this._host.onOutsidePress(press.onFocusable);
			},
			onEscape: () => {
				this._host.onEscape();
			},
		});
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

	private _focus(target: BrnFocusTarget, trigger: BrnTriggerId | null): void {
		afterNextRender(
			{
				write: () => {
					this._focusNow(target, trigger);
				},
			},
			{ injector: this._host.injector },
		);
	}

	private _focusNow(target: BrnFocusTarget, trigger: BrnTriggerId | null): void {
		const triggerElement = this._host.triggerElement(trigger);
		switch (target) {
			case 'popup-initial': {
				const content = this._host.content();
				if (content === null) return;
				const first = content.querySelector<HTMLElement>('[autofocus]') ?? tabbables(content)[0] ?? content;
				first.focus();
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

	private _focusBeside(trigger: HTMLElement | null, step: 1 | -1): void {
		if (trigger === null) return;
		const content = this._host.content();
		const order = tabbables(this._host.document).filter((element) => !content?.contains(element));
		const index = order.indexOf(trigger);
		order[index + step]?.focus();
	}

	destroy(): void {
		this._leaveTree?.();
		this._leaveTree = null;
		this._unlockScroll();
	}
}

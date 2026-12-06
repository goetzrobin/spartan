import { type Injector, NgZone, afterNextRender } from '@angular/core';
import { autoUpdate } from '@floating-ui/dom';
import { brnCutoutPath } from './brn-popover-cutout';
import { BRN_POPOVER_SURFACE } from './brn-popover-positioning';
import type { BrnPopoverInput } from './model/brn-popover-model';

function topLevel(element: Element, body: HTMLElement): Element {
	let own = element;
	while (own.parentElement !== null && own.parentElement !== body) own = own.parentElement;
	return own;
}

export class BrnPageBlock {
	private _scrollLocked: string | null = null;
	private _madeInert: Element[] = [];
	private _backdrop: HTMLElement | null = null;
	private _lockWanted = false;
	private _stopFollowing: (() => void) | null = null;

	constructor(
		private readonly _document: Document,
		private readonly _injector: Injector,
		private readonly _content: () => HTMLElement | null,
	) {}

	public get backdrop(): HTMLElement | null {
		return this._backdrop;
	}

	lockScroll(input: BrnPopoverInput | null): void {
		this._lockWanted = true;
		if (input !== 'touch') {
			this._lock();
			return;
		}
		afterNextRender(
			{
				read: () => {
					this._lockWhenCovering();
				},
			},
			{ injector: this._injector },
		);
	}

	unlockScroll(): void {
		this._lockWanted = false;
		if (this._scrollLocked === null) return;
		this._document.documentElement.style.overflow = this._scrollLocked;
		this._scrollLocked = null;
	}

	showBackdrop(cutout: HTMLElement | null): void {
		if (this._backdrop !== null) return;
		const backdrop = this._document.createElement('div');
		backdrop.setAttribute('role', 'presentation');
		backdrop.setAttribute('data-brn-popover-backdrop', '');
		backdrop.style.position = 'fixed';
		backdrop.style.inset = '0';
		backdrop.style.userSelect = 'none';
		const surface = this._injector.get(BRN_POPOVER_SURFACE, null, { self: true });
		if (surface !== null) {
			backdrop.className = surface.backdropClass;
			backdrop.setAttribute('data-open', '');
		}
		this._backdrop = backdrop;
		afterNextRender(
			{
				write: () => {
					this._placeBackdrop(backdrop, surface === null ? cutout : null);
				},
			},
			{ injector: this._injector },
		);
	}

	hideBackdrop(): void {
		this._stopFollowing?.();
		this._stopFollowing = null;
		const backdrop = this._backdrop;
		this._backdrop = null;
		if (backdrop === null) return;
		if (!backdrop.hasAttribute('data-open')) {
			backdrop.remove();
			return;
		}
		backdrop.removeAttribute('data-open');
		backdrop.setAttribute('data-closed', '');
		const exits = backdrop.getAnimations().map((animation) => animation.finished);
		void Promise.allSettled(exits).then(() => {
			backdrop.remove();
		});
	}

	makeOutsideInert(): void {
		const content = this._content();
		const body = this._document.body;
		if (content === null || this._madeInert.length > 0) return;
		const own = topLevel(content, body);
		this._madeInert = Array.from(body.children).filter(
			(child) => child !== own && child !== this._backdrop && !child.hasAttribute('inert'),
		);
		for (const child of this._madeInert) child.setAttribute('inert', '');
	}

	restoreOutside(): void {
		for (const child of this._madeInert) child.removeAttribute('inert');
		this._madeInert = [];
	}

	destroy(): void {
		this.unlockScroll();
		this.hideBackdrop();
		this.restoreOutside();
	}

	private _lock(): void {
		if (this._scrollLocked !== null) return;
		const root = this._document.documentElement;
		this._scrollLocked = root.style.overflow;
		root.style.overflow = 'hidden';
	}

	private _lockWhenCovering(): void {
		const content = this._content();
		if (!this._lockWanted || content === null) return;
		if (content.getBoundingClientRect().width >= this._document.documentElement.clientWidth) this._lock();
	}

	private _placeBackdrop(backdrop: HTMLElement, cutout: HTMLElement | null): void {
		const content = this._content();
		if (this._backdrop !== backdrop || content === null) return;
		topLevel(content, this._document.body).before(backdrop);
		if (cutout === null) return;
		const clip = () => {
			const style = getComputedStyle(cutout);
			const radii = {
				topLeft: style.borderTopLeftRadius,
				topRight: style.borderTopRightRadius,
				bottomRight: style.borderBottomRightRadius,
				bottomLeft: style.borderBottomLeftRadius,
			};
			const screen = backdrop.getBoundingClientRect();
			backdrop.style.clipPath = brnCutoutPath(cutout.getBoundingClientRect(), radii, screen.width, screen.height);
		};
		this._stopFollowing = this._injector.get(NgZone).runOutsideAngular(() => autoUpdate(cutout, backdrop, clip));
	}
}

import { type Injector, NgZone } from '@angular/core';
import { autoUpdate } from '@floating-ui/dom';
import { brnFiniteAnimations } from '@spartan-ng/brain/core';
import { BrnPopoverAfterRender } from './brn-popover-after-render';
import { brnCutoutPath } from './brn-popover-cutout';
import { brnBlockOutside, brnLockPageScroll, brnUnblockOutside, brnUnlockPageScroll } from './brn-popover-page-state';
import { BRN_POPOVER_SURFACE } from './brn-popover-positioning';
import type { BrnScrollLockTiming } from './model/brn-popover-model';
import { brnCoversViewport } from './model/brn-popover-scroll-lock';

function topLevel(element: Element, body: HTMLElement): Element {
	let own = element;
	while (own.parentElement !== null && own.parentElement !== body) own = own.parentElement;
	return own;
}

export class BrnPageBlock {
	private readonly _render: BrnPopoverAfterRender;
	private _scrollLocked = false;
	private _backdrop: HTMLElement | null = null;
	private _lockWanted = false;
	private _stopFollowing: (() => void) | null = null;

	constructor(
		private readonly _document: Document,
		private readonly _injector: Injector,
		private readonly _content: () => HTMLElement | null,
	) {
		this._render = new BrnPopoverAfterRender(_injector);
	}

	public get backdrop(): HTMLElement | null {
		return this._backdrop;
	}

	lockScroll(when: BrnScrollLockTiming): void {
		this._lockWanted = true;
		switch (when) {
			case 'immediate': {
				this._lock();
				return;
			}
			case 'when-covering': {
				this._render.read(() => {
					this._lockWhenCovering();
				});
				return;
			}
		}
	}

	unlockScroll(): void {
		this._lockWanted = false;
		if (!this._scrollLocked) return;
		this._scrollLocked = false;
		brnUnlockPageScroll(this._document);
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
		this._render.write(() => {
			this._placeBackdrop(backdrop, surface === null ? cutout : null);
		});
	}

	hideBackdrop(): void {
		this._stopFollowing?.();
		this._stopFollowing = null;
		const backdrop = this._backdrop;
		this._backdrop = null;
		if (backdrop === null) return;
		if (!backdrop.hasAttribute('data-open') || !backdrop.isConnected) {
			backdrop.remove();
			return;
		}
		backdrop.removeAttribute('data-open');
		backdrop.setAttribute('data-closed', '');
		const exits = brnFiniteAnimations(backdrop).map((animation) => animation.finished);
		void Promise.allSettled(exits).then(() => {
			backdrop.remove();
		});
	}

	makeOutsideInert(depth: () => number): void {
		const content = this._content();
		if (content === null) return;
		const keep: Element[] = [content];
		if (this._backdrop !== null) keep.push(this._backdrop);
		brnBlockOutside(this._document, this, keep, depth);
	}

	restoreOutside(): void {
		brnUnblockOutside(this._document, this);
	}

	destroy(): void {
		this.unlockScroll();
		this.hideBackdrop();
		this.restoreOutside();
	}

	private _lock(): void {
		if (this._scrollLocked) return;
		this._scrollLocked = true;
		brnLockPageScroll(this._document);
	}

	private _lockWhenCovering(): void {
		const content = this._content();
		if (!this._lockWanted || content === null) return;
		if (brnCoversViewport(content.getBoundingClientRect().width, this._document.documentElement.clientWidth)) {
			this._lock();
		}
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

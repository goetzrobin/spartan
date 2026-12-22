import { DOCUMENT } from '@angular/common';
import { Injectable, NgZone, inject } from '@angular/core';
import { brnPx } from '@spartan-ng/brain/core';
import type { BrnOverlayPressMoment } from '../model/brn-overlay-press-policy';
import { brnWithinBranch } from './brn-overlay-branch';
import { brnFocusLeft } from './brn-overlay-focus-out';
import { type BrnOverlayListeners, brnListenOn, brnUnlistenOn } from './brn-overlay-listeners';
import {
	type BrnLeftOverlay,
	type BrnOpenOverlay,
	type BrnOverlayMember,
	brnHolder,
	brnLifetimeAnchor,
	brnOpenMembers,
	brnOriginOf,
	brnReturnTarget,
} from './brn-overlay-origin';
import {
	brnClickPress,
	brnClickedOutside,
	brnDraggedOutside,
	brnPathElements,
	brnPressedInside,
	brnReachedBy,
	brnReleasedWithin,
	brnTakesPress,
	brnTouchStart,
} from './brn-overlay-press';
import { type BrnOverlayDrag, BrnOverlayPressRunner } from './brn-overlay-press-runner';
import type {
	BrnEscapeClaim,
	BrnOutsidePress,
	BrnOverlayMembership,
	BrnOverlayOrigin,
	BrnOverlayRegistration,
} from './brn-overlay-registration';
import { brnStartedIn } from './brn-overlay-shadow-roots';

const IME_KEY_CODE = 229;
const CLICK_TRIGGER = '[data-brn-click-trigger]';

@Injectable({ providedIn: 'root' })
export class BrnOverlayTree {
	private readonly _document = inject(DOCUMENT);
	private readonly _zone = inject(NgZone);
	private readonly _stack: BrnOverlayMember[] = [];
	private readonly _claims = new Set<BrnEscapeClaim>();
	private readonly _rootHandled = new WeakSet<Event>();
	private readonly _press = new BrnOverlayPressRunner(() => this._overlays());

	private readonly _onPointerDown = (event: PointerEvent) => {
		if (this._seenInRoot(event)) return;
		const button = event.button === 0 ? 'primary' : 'other';
		const path = brnPathElements(event);
		const open = this._overlays();
		const inside = brnPressedInside(open, path);
		const input = event.pointerType === 'touch' ? 'touch' : 'mouse';
		const sloppy = brnReachedBy(this._overlays(), event, input, 'press');
		this._close(
			event,
			this._press.closes({ type: 'pointer-down', path, button, open, inside, press: event, input, sloppy }),
		);
	};

	private readonly _onMouseDown = (event: MouseEvent) => {
		if (this._seenInRoot(event)) return;
		const outside = brnReachedBy(this._overlays(), event, this._press.input(), 'tap');
		this._close(event, this._press.closes({ type: 'mouse-down', outside }));
	};

	private readonly _onPointerEnd = (event: PointerEvent | MouseEvent) => {
		if (this._seenInRoot(event)) return;
		if (event.type === 'pointercancel') {
			this._press.send({ type: 'pointer-cancel', prevented: this._press.prevented() });
			return;
		}
		const within = brnReleasedWithin(this._overlays(), brnPathElements(event));
		this._press.send({ type: 'pointer-up', within, prevented: this._press.prevented() });
	};

	private readonly _onClick = (event: MouseEvent) => {
		if (this._seenInRoot(event)) return;
		const fromPointer = event.detail !== 0;
		const start = fromPointer ? this._press.path() : null;
		const seen = this._press.seen();
		const path = brnPathElements(event);
		const press = brnClickPress(path);
		const hit = event.composedPath()[0] ?? null;
		const sawPress = (overlay: BrnOverlayRegistration) => !fromPointer || seen.includes(overlay);
		const input = this._press.input();
		const outside = brnClickedOutside(this._overlays(), { press, hit, path, start }, sawPress).filter((overlay) =>
			brnTakesPress(overlay, input, 'click'),
		);
		this._close(event, this._press.closes({ type: 'click', outside }));
	};

	private readonly _onTouchStart = (event: TouchEvent) => {
		if (this._seenInRoot(event)) return;
		const open = this._overlays();
		const sloppy = open.filter((overlay) => brnTakesPress(overlay, 'touch', 'tap'));
		this._press.send({ type: 'touch-started', ...brnTouchStart(event), open, sloppy });
	};

	private readonly _onTouchMove = (event: TouchEvent) => {
		const [touch] = Array.from(event.touches);
		if (this._seenInRoot(event) || touch === undefined) return;
		const moved = {
			type: 'touch-moved',
			fingers: event.touches.length,
			x: brnPx(touch.clientX),
			y: brnPx(touch.clientY),
		} as const;
		this._closeFrom(event, this._press.ended(moved), 'drag');
	};

	private readonly _onTouchEnd = (event: TouchEvent) => {
		if (this._seenInRoot(event)) return;
		this._closeFrom(event, this._press.ended({ type: 'touch-ended', remaining: event.touches.length }), 'lift');
	};

	private readonly _onKeyDown = (event: KeyboardEvent) => {
		if (this._handledInRoot(event) || event.key !== 'Escape' || event.isComposing || event.keyCode === IME_KEY_CODE) {
			return;
		}
		const top = this._open().at(-1)?.overlay;
		if (!top) {
			return;
		}
		if (this._overlays().some((overlay) => overlay.watchesCloseRequests())) event.preventDefault();
		const path = brnPathElements(event);
		const claimed = [...this._claims].some((claim) => path.includes(claim.element) && claim.handles(event));
		if (claimed) return;
		const outcome = top.onEscape(event);
		if (outcome.dismissed) event.preventDefault();
		if (outcome.propagation === 'stopped') event.stopPropagation();
	};

	private readonly _onFocusIn = (event: FocusEvent) => {
		const path = brnPathElements(event);
		if (this._handledInRoot(event) || path.length === 0) {
			return;
		}
		this._hold(path);
		if (this._pressOnClickTrigger()) {
			return;
		}
		const leaving = brnFocusLeft(this._overlays(), path, event.relatedTarget);
		for (const overlay of leaving.reverse()) overlay.onFocusOut(event);
	};

	public register(overlay: BrnOverlayRegistration): BrnOverlayMembership {
		if (this._open().length === 0) {
			this._listen();
		}
		const origin = this.originOf(overlay.opener());
		this._forgetLeft();
		const roots = overlay.roots();
		const present = Array.from(this._document.body.children);
		this._press.send({ type: 'overlay-registered', overlay, present });
		for (const root of roots.filter((root) => !this._listensOn(root))) {
			this._zone.runOutsideAngular(() => {
				brnListenOn(root, this._listeners());
			});
		}
		this._stack.push({ kind: 'open', overlay, roots, held: null });
		return Object.freeze({
			leave: () => {
				this._unregister(overlay);
			},
			origin,
			depth: () => this._stack.findIndex((member) => member.kind === 'open' && member.overlay === overlay),
		});
	}

	within(popup: Element, node: Node): boolean {
		return brnWithinBranch(this._overlays(), popup, node);
	}

	public originOf(opener: HTMLElement | null): BrnOverlayOrigin {
		return brnOriginOf(this._stack, opener);
	}

	public lifetimeAnchor(origin: BrnOverlayOrigin | null): HTMLElement | null {
		return brnLifetimeAnchor(origin);
	}

	public heldFocus(): HTMLElement | null {
		const holder = this._open()
			.filter((member) => member.overlay.holdsFocus() && member.held?.isConnected === true)
			.at(-1);
		return holder?.held ?? null;
	}

	private _hold(path: readonly Element[]): void {
		const [focused] = path;
		if (!(focused instanceof HTMLElement)) return;
		const index = this._stack
			.flatMap((member, at) =>
				member.kind === 'open' && member.overlay.popup?.()?.contains(focused) === true ? [at] : [],
			)
			.at(-1);
		const member = index === undefined ? undefined : this._stack[index];
		if (index === undefined || member?.kind !== 'open') return;
		this._stack.splice(index, 1, { ...member, held: focused });
	}

	public returnTarget(origin: BrnOverlayOrigin | null): HTMLElement | null {
		return brnReturnTarget(origin);
	}

	claimEscape(claim: BrnEscapeClaim): () => void {
		this._claims.add(claim);
		return () => this._claims.delete(claim);
	}

	private _unregister(overlay: BrnOverlayRegistration): void {
		const index = this._stack.findIndex((member) => member.kind === 'open' && member.overlay === overlay);
		const member = this._stack[index];
		if (member?.kind !== 'open') {
			return;
		}
		const popup = overlay.popup?.() ?? null;
		const left: BrnLeftOverlay[] = popup === null ? [] : [{ kind: 'left', popup, holder: brnHolder(overlay) }];
		this._stack.splice(index, 1, ...left);
		for (const root of member.roots.filter((root) => !this._listensOn(root))) brnUnlistenOn(root, this._listeners());
		if (this._open().length === 0) {
			this._unlisten();
		}
	}

	private _close(event: MouseEvent, closes: readonly BrnOverlayRegistration[]): void {
		const press = brnClickPress(brnPathElements(event));
		for (const overlay of [...closes].reverse()) overlay.onOutsidePress(this._press.placed(press, overlay), event);
	}

	private _closeFrom(event: TouchEvent, start: BrnOverlayDrag | null, moment: BrnOverlayPressMoment): void {
		if (start === null) return;
		const press: BrnOutsidePress = { target: start.path[0] ?? null, control: null, place: 'page' };
		const outside = brnDraggedOutside(this._overlays(), start).filter((overlay) =>
			brnTakesPress(overlay, 'touch', moment),
		);
		for (const overlay of outside.reverse()) overlay.onOutsidePress(this._press.placed(press, overlay), event);
	}

	private _overlays(): BrnOverlayRegistration[] {
		return this._open().map((member) => member.overlay);
	}

	private _open(): BrnOpenOverlay[] {
		return brnOpenMembers(this._stack);
	}

	private _forgetLeft(): void {
		const open = this._open();
		this._stack.splice(0, this._stack.length, ...open);
	}

	private _handledInRoot(event: Event): boolean {
		if (this._rootHandled.has(event)) return true;
		if (event.currentTarget instanceof ShadowRoot) this._rootHandled.add(event);
		return false;
	}

	private _listensOn(root: ShadowRoot): boolean {
		return this._open().some((member) => member.roots.includes(root));
	}

	private _seenInRoot(event: Event): boolean {
		return this._open().some(({ roots }) => roots.some((root) => brnStartedIn(event, root)));
	}

	private _pressOnClickTrigger(): boolean {
		return this._press.path()?.some((node) => node.matches(CLICK_TRIGGER)) === true;
	}

	private _listen(): void {
		this._zone.runOutsideAngular(() => {
			brnListenOn(this._document, this._listeners());
		});
	}

	private _unlisten(): void {
		this._press.send({ type: 'tree-emptied' });
		brnUnlistenOn(this._document, this._listeners());
	}

	private _listeners(): BrnOverlayListeners {
		return {
			pointerDown: this._onPointerDown,
			mouseDown: this._onMouseDown,
			pointerEnd: this._onPointerEnd,
			click: this._onClick,
			touchStart: this._onTouchStart,
			touchMove: this._onTouchMove,
			touchEnd: this._onTouchEnd,
			keyDown: this._onKeyDown,
			focusIn: this._onFocusIn,
		};
	}
}

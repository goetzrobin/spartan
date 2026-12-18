import { DOCUMENT } from '@angular/common';
import { Injectable, NgZone, inject } from '@angular/core';
import { brnFocusMovedWithinAncestors } from './brn-overlay-ancestors';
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
	type BrnPressStart,
	brnClickPress,
	brnClickedOutside,
	brnDraggedOutside,
	brnOverlayContains,
	brnPathElements,
	brnTouchDragged,
	brnTouchStart,
} from './brn-overlay-press';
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
	private _press: BrnPressStart = { pointer: null, touch: null };
	private readonly _pressSeen = new WeakSet<BrnOverlayRegistration>();
	private readonly _rootHandled = new WeakSet<Event>();
	private _pressEnd: ReturnType<typeof setTimeout> | undefined = undefined;

	private readonly _onPointerDown = (event: PointerEvent) => {
		if (this._seenInRoot(event)) return;
		clearTimeout(this._pressEnd);
		this._press = { ...this._press, pointer: event.button === 0 ? brnPathElements(event) : null };
		if (this._press.pointer === null) return;
		for (const { overlay } of this._open()) this._pressSeen.add(overlay);
	};

	private readonly _onPointerEnd = (event: PointerEvent) => {
		if (this._seenInRoot(event)) return;
		clearTimeout(this._pressEnd);
		if (event.type === 'pointercancel') {
			this._press = { ...this._press, pointer: null };
			return;
		}
		this._pressEnd = setTimeout(() => {
			this._press = { ...this._press, pointer: null };
		});
	};

	private readonly _onClick = (event: MouseEvent) => {
		if (this._seenInRoot(event)) return;
		const fromPointer = event.detail !== 0;
		const start = fromPointer ? this._press.pointer : null;
		const path = brnPathElements(event);
		const press = brnClickPress(path);
		const hit = event.composedPath()[0] ?? null;
		this._press = { ...this._press, pointer: null };
		const sawPress = (overlay: BrnOverlayRegistration) => !fromPointer || this._pressSeen.has(overlay);
		const outside = brnClickedOutside(this._overlays(), { press, hit, path, start }, sawPress).filter((overlay) =>
			overlay.takesOutsidePress(),
		);
		for (const overlay of outside.reverse()) {
			overlay.onOutsidePress(press, event);
		}
	};

	private readonly _onTouchStart = (event: TouchEvent) => {
		if (this._seenInRoot(event)) return;
		this._press = { ...this._press, touch: brnTouchStart(event, this._overlays()) };
	};

	private readonly _onTouchMove = (event: TouchEvent) => {
		const start = this._press.touch;
		const [touch] = Array.from(event.touches);
		if (this._seenInRoot(event) || start === null || touch === undefined) return;
		if (event.touches.length !== 1) {
			this._press = { ...this._press, touch: null };
			return;
		}
		if (!brnTouchDragged(start, touch)) return;
		this._press = { ...this._press, touch: null };
		const press: BrnOutsidePress = { target: start.path[0] ?? null, control: null };
		const outside = brnDraggedOutside(this._overlays(), start).filter((overlay) => overlay.takesOutsidePress());
		for (const overlay of outside.reverse()) overlay.onOutsidePress(press, event);
	};

	private readonly _onKeyDown = (event: KeyboardEvent) => {
		if (this._handledInRoot(event) || event.key !== 'Escape' || event.isComposing || event.keyCode === IME_KEY_CODE) {
			return;
		}
		const top = this._open().at(-1)?.overlay;
		if (!top) {
			return;
		}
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
		const overlays = this._overlays();
		const leaving = overlays.filter(
			(_, index) =>
				!overlays.slice(index).some((member) => brnOverlayContains(member, path)) &&
				!brnFocusMovedWithinAncestors(overlays, index, path, event.relatedTarget),
		);
		for (const overlay of leaving.reverse()) overlay.onFocusOut(event);
	};

	public register(overlay: BrnOverlayRegistration): BrnOverlayMembership {
		if (this._open().length === 0) {
			this._listen();
		}
		const origin = this.originOf(overlay.opener());
		this._forgetLeft();
		const roots = overlay.roots();
		this._pressSeen.delete(overlay);
		for (const root of roots.filter((root) => !this._listensOn(root))) {
			this._zone.runOutsideAngular(() => {
				this._listenOn(root);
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
		if (popup.contains(node)) return true;
		const overlays = this._overlays();
		const start = overlays.findIndex((overlay) => overlay.popup?.() === popup);
		if (start === -1) return false;
		const branch: Element[] = [popup];
		for (const overlay of overlays.slice(start + 1)) {
			const elements = overlay.elements();
			if (!elements.some((element) => branch.some((member) => member.contains(element)))) continue;
			if (elements.some((element) => element.contains(node))) return true;
			const own = overlay.popup?.() ?? null;
			if (own !== null) branch.push(own);
		}
		return false;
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
		for (const root of member.roots.filter((root) => !this._listensOn(root))) this._unlistenOn(root);
		if (this._open().length === 0) {
			this._unlisten();
		}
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
		return this._press.pointer?.some((node) => node.matches(CLICK_TRIGGER)) === true;
	}

	private _listen(): void {
		this._zone.runOutsideAngular(() => {
			this._listenOn(this._document);
		});
	}

	private _unlisten(): void {
		this._press = { pointer: null, touch: null };
		clearTimeout(this._pressEnd);
		this._unlistenOn(this._document);
	}

	private _listenOn(target: Document | ShadowRoot): void {
		target.addEventListener('pointerdown', this._onPointerDown as EventListener, true);
		target.addEventListener('pointerup', this._onPointerEnd as EventListener, true);
		target.addEventListener('pointercancel', this._onPointerEnd as EventListener, true);
		target.addEventListener('click', this._onClick as EventListener, true);
		target.addEventListener('touchstart', this._onTouchStart as EventListener, { capture: true, passive: true });
		target.addEventListener('touchmove', this._onTouchMove as EventListener, { capture: true, passive: true });
		target.addEventListener('keydown', this._onKeyDown as EventListener);
		target.addEventListener('focusin', this._onFocusIn as EventListener);
	}

	private _unlistenOn(target: Document | ShadowRoot): void {
		target.removeEventListener('pointerdown', this._onPointerDown as EventListener, true);
		target.removeEventListener('pointerup', this._onPointerEnd as EventListener, true);
		target.removeEventListener('pointercancel', this._onPointerEnd as EventListener, true);
		target.removeEventListener('click', this._onClick as EventListener, true);
		target.removeEventListener('touchstart', this._onTouchStart as EventListener, true);
		target.removeEventListener('touchmove', this._onTouchMove as EventListener, true);
		target.removeEventListener('keydown', this._onKeyDown as EventListener);
		target.removeEventListener('focusin', this._onFocusIn as EventListener);
	}
}

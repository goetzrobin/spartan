import { DOCUMENT } from '@angular/common';
import { Injectable, NgZone, inject } from '@angular/core';

export interface BrnOutsidePress {
	target: EventTarget | null;
	onFocusable: boolean;
}

export interface BrnOverlayRegistration {
	elements: () => readonly Element[];
	backdrop?: () => Element | null;
	popup?: () => Element | null;
	opener: () => HTMLElement | null;
	origin: () => BrnOverlayOrigin | null;
	onOutsidePress: (press: BrnOutsidePress) => void;
	onEscape: () => BrnEscapeOutcome;
	onFocusOut: () => void;
}

export type BrnEscapeOutcome = 'dismissed' | 'kept';

export interface BrnOverlayOrigin {
	readonly opener: HTMLElement | null;
	readonly parent: BrnOverlayOrigin | null;
}

export interface BrnOverlayMembership {
	readonly leave: () => void;
	readonly origin: BrnOverlayOrigin;
}

export interface BrnEscapeClaim {
	element: Element;
	handles: (event: KeyboardEvent) => boolean;
}

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
const IME_KEY_CODE = 229;
const CLICK_TRIGGER = '[aria-haspopup="dialog"]';

function pathElements(event: Event): Element[] {
	return event.composedPath().filter((node): node is Element => node instanceof Element);
}

function deepActiveElement(document: Document): Element | null {
	let active = document.activeElement;
	while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
	return active;
}

function focusPressedControl(path: readonly Element[], closed: readonly BrnOverlayRegistration[]): void {
	const control = path.find((node) => node.matches(FOCUSABLE));
	if (!(control instanceof HTMLElement)) return;
	const document = control.ownerDocument;
	const active = deepActiveElement(document);
	if (active === control) return;
	const lost =
		active === null ||
		active === document.body ||
		closed.some((overlay) => overlay.popup?.()?.contains(active) === true);
	if (lost) control.focus();
}

function contains(overlay: BrnOverlayRegistration, path: readonly Element[]): boolean {
	const elements = overlay.elements();
	return path.some((node) => elements.includes(node));
}

@Injectable({ providedIn: 'root' })
export class BrnOverlayTree {
	private readonly _document = inject(DOCUMENT);
	private readonly _zone = inject(NgZone);
	private readonly _stack: BrnOverlayRegistration[] = [];
	private readonly _claims = new Set<BrnEscapeClaim>();
	private _pressStart: Element[] | null = null;
	private readonly _pressSeen = new WeakSet<BrnOverlayRegistration>();
	private _pressEnd: ReturnType<typeof setTimeout> | undefined = undefined;

	private readonly _onPointerDown = (event: PointerEvent) => {
		clearTimeout(this._pressEnd);
		this._pressStart = event.button === 0 ? pathElements(event) : null;
		if (this._pressStart === null) return;
		for (const overlay of this._stack) this._pressSeen.add(overlay);
	};

	private readonly _onPointerEnd = (event: PointerEvent) => {
		clearTimeout(this._pressEnd);
		if (event.type === 'pointercancel') {
			this._pressStart = null;
			return;
		}
		this._pressEnd = setTimeout(() => {
			this._pressStart = null;
		});
	};

	private readonly _onClick = (event: MouseEvent) => {
		const fromPointer = event.detail !== 0;
		const start = fromPointer ? this._pressStart : null;
		this._pressStart = null;
		const path = pathElements(event);
		const press: BrnOutsidePress = {
			target: path[0] ?? null,
			onFocusable: path.some((node) => node.matches(FOCUSABLE)),
		};
		const owner = this._stack.findIndex((overlay) => press.target !== null && overlay.backdrop?.() === press.target);
		const outside = this._stack.filter((overlay, index) => {
			if (index < owner || (fromPointer && !this._pressSeen.has(overlay))) return false;
			const family = this._stack.slice(index);
			const inFamily = (nodes: readonly Element[]) => family.some((member) => contains(member, nodes));
			return !inFamily(path) && !(start && inFamily(start));
		});
		for (const overlay of outside.reverse()) {
			overlay.onOutsidePress(press);
		}
		if (outside.length > 0) focusPressedControl(path, outside);
	};

	private readonly _onKeyDown = (event: KeyboardEvent) => {
		if (event.key !== 'Escape' || event.isComposing || event.keyCode === IME_KEY_CODE) {
			return;
		}
		const top = this._stack.at(-1);
		if (!top) {
			return;
		}
		const path = pathElements(event);
		const claimed = [...this._claims].some((claim) => path.includes(claim.element) && claim.handles(event));
		if (!claimed && top.onEscape() === 'dismissed') {
			event.preventDefault();
		}
	};

	private readonly _onFocusIn = (event: FocusEvent) => {
		const target = event.target;
		if (!(target instanceof Element) || this._pressOnClickTrigger()) {
			return;
		}
		for (const overlay of [...this._stack].reverse()) {
			if (!this._holds(overlay, target)) overlay.onFocusOut();
		}
	};

	public register(overlay: BrnOverlayRegistration): BrnOverlayMembership {
		if (this._stack.length === 0) {
			this._listen();
		}
		const opener = overlay.opener();
		const holders = opener === null ? [] : this._stack.filter((other) => other.popup?.()?.contains(opener));
		const origin: BrnOverlayOrigin = Object.freeze({ opener, parent: holders.at(-1)?.origin() ?? null });
		this._pressSeen.delete(overlay);
		this._stack.push(overlay);
		return Object.freeze({
			leave: () => {
				this._unregister(overlay);
			},
			origin,
		});
	}

	within(popup: Element, node: Node): boolean {
		if (popup.contains(node)) return true;
		const start = this._stack.findIndex((overlay) => overlay.popup?.() === popup);
		if (start === -1) return false;
		const branch: Element[] = [popup];
		for (const overlay of this._stack.slice(start + 1)) {
			const elements = overlay.elements();
			if (!elements.some((element) => branch.some((member) => member.contains(element)))) continue;
			if (elements.some((element) => element.contains(node))) return true;
			const own = overlay.popup?.() ?? null;
			if (own !== null) branch.push(own);
		}
		return false;
	}

	public returnTarget(origin: BrnOverlayOrigin | null): HTMLElement | null {
		for (let step = origin; step !== null; step = step.parent) {
			if (step.opener?.isConnected) return step.opener;
		}
		return null;
	}

	claimEscape(claim: BrnEscapeClaim): () => void {
		this._claims.add(claim);
		return () => this._claims.delete(claim);
	}

	private _unregister(overlay: BrnOverlayRegistration): void {
		const index = this._stack.indexOf(overlay);
		if (index === -1) {
			return;
		}
		this._stack.splice(index, 1);
		if (this._stack.length === 0) {
			this._unlisten();
		}
	}

	private _holds(overlay: BrnOverlayRegistration, target: Element): boolean {
		const index = this._stack.indexOf(overlay);
		return this._stack.slice(index).some((member) => member.elements().some((element) => element.contains(target)));
	}

	private _pressOnClickTrigger(): boolean {
		return this._pressStart?.some((node) => node.matches(CLICK_TRIGGER)) === true;
	}

	private _listen(): void {
		this._zone.runOutsideAngular(() => {
			this._document.addEventListener('pointerdown', this._onPointerDown, true);
			this._document.addEventListener('pointerup', this._onPointerEnd, true);
			this._document.addEventListener('pointercancel', this._onPointerEnd, true);
			this._document.addEventListener('click', this._onClick, true);
			this._document.addEventListener('keydown', this._onKeyDown);
			this._document.addEventListener('focusin', this._onFocusIn);
		});
	}

	private _unlisten(): void {
		this._pressStart = null;
		clearTimeout(this._pressEnd);
		this._document.removeEventListener('pointerdown', this._onPointerDown, true);
		this._document.removeEventListener('pointerup', this._onPointerEnd, true);
		this._document.removeEventListener('pointercancel', this._onPointerEnd, true);
		this._document.removeEventListener('click', this._onClick, true);
		this._document.removeEventListener('keydown', this._onKeyDown);
		this._document.removeEventListener('focusin', this._onFocusIn);
	}
}

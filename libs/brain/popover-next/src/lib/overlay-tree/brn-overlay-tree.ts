import { DOCUMENT } from '@angular/common';
import { Injectable, NgZone, inject } from '@angular/core';
import type { BrnOutsidePressed } from '../model/brn-popover-model';

export interface BrnOutsidePress {
	target: EventTarget | null;
	control: HTMLElement | null;
}

export interface BrnOverlayRegistration {
	elements: () => readonly Element[];
	backdrop?: () => Element | null;
	popup?: () => Element | null;
	opener: () => HTMLElement | null;
	origin: () => BrnOverlayOrigin | null;
	roots: () => readonly ShadowRoot[];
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
	readonly depth: () => number;
}

export interface BrnEscapeClaim {
	element: Element;
	handles: (event: KeyboardEvent) => boolean;
}

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
const IME_KEY_CODE = 229;
const CLICK_TRIGGER = '[data-brn-click-trigger]';

function pathElements(event: Event): Element[] {
	return event.composedPath().filter((node): node is Element => node instanceof Element);
}

function pressedControl(path: readonly Element[]): HTMLElement | null {
	const control = path.find((node) => node.matches(FOCUSABLE));
	return control instanceof HTMLElement ? control : null;
}

export function brnOutsidePressed(press: BrnOutsidePress): BrnOutsidePressed {
	return press.control === null ? { kind: 'none' } : { kind: 'control', element: press.control };
}

function contains(overlay: BrnOverlayRegistration, path: readonly Element[]): boolean {
	const elements = overlay.elements();
	return path.some((node) => elements.includes(node));
}

interface BrnOverlayMember {
	readonly overlay: BrnOverlayRegistration;
	readonly roots: readonly ShadowRoot[];
}

export function brnShadowRoots(element: Element | null): ShadowRoot[] {
	const roots: ShadowRoot[] = [];
	if (typeof ShadowRoot === 'undefined') return roots;
	for (
		let node: Node | null = element;
		node !== null;
		node = node instanceof ShadowRoot ? node.host : node.parentNode
	) {
		if (node instanceof ShadowRoot) roots.push(node);
	}
	return roots;
}

function scopesAbove(root: ShadowRoot): Node[] {
	let node = root.host.getRootNode();
	const scopes = [node];
	while (node instanceof ShadowRoot) {
		node = node.host.getRootNode();
		scopes.push(node);
	}
	return scopes;
}

function startedIn(event: Event, root: ShadowRoot): boolean {
	const scopes = scopesAbove(root);
	const scope = scopes.findIndex((node) => node === event.currentTarget);
	if (scope === -1) return false;
	const path = event.composedPath();
	if (path.includes(root)) return true;
	const hidden = [root, ...scopes.slice(0, scope)].filter(
		(node) => node instanceof ShadowRoot && node.mode === 'closed',
	);
	const outermost = hidden.at(-1);
	return outermost instanceof ShadowRoot && path[0] === outermost.host;
}

@Injectable({ providedIn: 'root' })
export class BrnOverlayTree {
	private readonly _document = inject(DOCUMENT);
	private readonly _zone = inject(NgZone);
	private readonly _stack: BrnOverlayMember[] = [];
	private readonly _claims = new Set<BrnEscapeClaim>();
	private _pressStart: Element[] | null = null;
	private readonly _pressSeen = new WeakSet<BrnOverlayRegistration>();
	private readonly _rootHandled = new WeakSet<Event>();
	private _pressEnd: ReturnType<typeof setTimeout> | undefined = undefined;

	private readonly _onPointerDown = (event: PointerEvent) => {
		if (this._seenInRoot(event)) return;
		clearTimeout(this._pressEnd);
		this._pressStart = event.button === 0 ? pathElements(event) : null;
		if (this._pressStart === null) return;
		for (const { overlay } of this._stack) this._pressSeen.add(overlay);
	};

	private readonly _onPointerEnd = (event: PointerEvent) => {
		if (this._seenInRoot(event)) return;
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
		if (this._seenInRoot(event)) return;
		const fromPointer = event.detail !== 0;
		const start = fromPointer ? this._pressStart : null;
		const path = pathElements(event);
		const press: BrnOutsidePress = {
			target: path[0] ?? null,
			control: pressedControl(path),
		};
		this._pressStart = null;
		const overlays = this._overlays();
		const owner = overlays.findIndex((overlay) => press.target !== null && overlay.backdrop?.() === press.target);
		const outside = overlays.filter((overlay, index) => {
			if (index < owner || (fromPointer && !this._pressSeen.has(overlay))) return false;
			const family = overlays.slice(index);
			const inFamily = (nodes: readonly Element[]) => family.some((member) => contains(member, nodes));
			return !inFamily(path) && !(start && inFamily(start));
		});
		for (const overlay of outside.reverse()) {
			overlay.onOutsidePress(press);
		}
	};

	private readonly _onKeyDown = (event: KeyboardEvent) => {
		if (this._handledInRoot(event) || event.key !== 'Escape' || event.isComposing || event.keyCode === IME_KEY_CODE) {
			return;
		}
		const top = this._stack.at(-1)?.overlay;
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
		const path = pathElements(event);
		if (this._handledInRoot(event) || path.length === 0 || this._pressOnClickTrigger()) {
			return;
		}
		const overlays = this._overlays();
		const leaving = overlays.filter((_, index) => !overlays.slice(index).some((member) => contains(member, path)));
		for (const overlay of leaving.reverse()) overlay.onFocusOut();
	};

	public register(overlay: BrnOverlayRegistration): BrnOverlayMembership {
		if (this._stack.length === 0) {
			this._listen();
		}
		const opener = overlay.opener();
		const holders = opener === null ? [] : this._overlays().filter((other) => other.popup?.()?.contains(opener));
		const origin: BrnOverlayOrigin = Object.freeze({ opener, parent: holders.at(-1)?.origin() ?? null });
		const roots = overlay.roots();
		this._pressSeen.delete(overlay);
		for (const root of roots.filter((root) => !this._listensOn(root))) {
			this._zone.runOutsideAngular(() => {
				this._listenOn(root);
			});
		}
		this._stack.push({ overlay, roots });
		return Object.freeze({
			leave: () => {
				this._unregister(overlay);
			},
			origin,
			depth: () => this._stack.findIndex((member) => member.overlay === overlay),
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
		const index = this._stack.findIndex((member) => member.overlay === overlay);
		if (index === -1) {
			return;
		}
		for (const { roots } of this._stack.splice(index, 1)) {
			for (const root of roots.filter((root) => !this._listensOn(root))) this._unlistenOn(root);
		}
		if (this._stack.length === 0) {
			this._unlisten();
		}
	}

	private _overlays(): BrnOverlayRegistration[] {
		return this._stack.map((member) => member.overlay);
	}

	private _handledInRoot(event: Event): boolean {
		if (this._rootHandled.has(event)) return true;
		if (event.currentTarget instanceof ShadowRoot) this._rootHandled.add(event);
		return false;
	}

	private _listensOn(root: ShadowRoot): boolean {
		return this._stack.some((member) => member.roots.includes(root));
	}

	private _seenInRoot(event: Event): boolean {
		return this._stack.some(({ roots }) => roots.some((root) => startedIn(event, root)));
	}

	private _pressOnClickTrigger(): boolean {
		return this._pressStart?.some((node) => node.matches(CLICK_TRIGGER)) === true;
	}

	private _listen(): void {
		this._zone.runOutsideAngular(() => {
			this._listenOn(this._document);
		});
	}

	private _unlisten(): void {
		this._pressStart = null;
		clearTimeout(this._pressEnd);
		this._unlistenOn(this._document);
	}

	private _listenOn(target: Document | ShadowRoot): void {
		target.addEventListener('pointerdown', this._onPointerDown as EventListener, true);
		target.addEventListener('pointerup', this._onPointerEnd as EventListener, true);
		target.addEventListener('pointercancel', this._onPointerEnd as EventListener, true);
		target.addEventListener('click', this._onClick as EventListener, true);
		target.addEventListener('keydown', this._onKeyDown as EventListener);
		target.addEventListener('focusin', this._onFocusIn as EventListener);
	}

	private _unlistenOn(target: Document | ShadowRoot): void {
		target.removeEventListener('pointerdown', this._onPointerDown as EventListener, true);
		target.removeEventListener('pointerup', this._onPointerEnd as EventListener, true);
		target.removeEventListener('pointercancel', this._onPointerEnd as EventListener, true);
		target.removeEventListener('click', this._onClick as EventListener, true);
		target.removeEventListener('keydown', this._onKeyDown as EventListener);
		target.removeEventListener('focusin', this._onFocusIn as EventListener);
	}
}

import { type Injector, type Signal, computed, signal } from '@angular/core';
import { type BrnMs, brnMs, brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverHandle } from './brn-popover-handle';
import { BrnPopoverInline } from './brn-popover-inline';
import { BrnPopoverInsides } from './brn-popover-insides';
import { BRN_POPOVER_SECOND_PORTAL, BRN_POPOVER_SECOND_VIEWPORT } from './brn-popover-messages';
import { type BrnPopoverSizedViewport, BrnPopoverSizer } from './brn-popover-sizer';
import type { BrnAnchor } from './brn-popover-virtual-anchor';
import { type BrnHoverAreasState, brnLatestHoverArea, nextBrnHoverAreas } from './model/brn-popover-hover-areas';
import type {
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnTriggerId,
	BrnTriggerPress,
	BrnTriggerTarget,
} from './model/brn-popover-model';
import type { BrnPopoverOwnerChange } from './model/brn-popover-owner-change';

export interface BrnPopoverViewportRef extends BrnPopoverSizedViewport {
	ownerChanged(change: BrnPopoverOwnerChange): void;
	payloadChanged(trigger: BrnTriggerId): void;
}

export interface BrnPopoverPopupRegistration {
	readonly id: Signal<string | undefined>;
	readonly instant: Signal<string | null>;
	readonly positionerClass: Signal<string>;
}

type BrnPopoverPopupPart =
	| { readonly kind: 'none' }
	| { readonly kind: 'registered'; readonly element: HTMLElement; readonly registration: BrnPopoverPopupRegistration };

type BrnPopoverSurfaceParts =
	| { readonly kind: 'none' }
	| { readonly kind: 'anchored'; readonly positioner: HTMLElement; readonly popup: BrnPopoverPopupPart }
	| { readonly kind: 'surface'; readonly popup: BrnPopoverPopupPart };

function surfacePopup(surface: BrnPopoverSurfaceParts): BrnPopoverPopupPart {
	switch (surface.kind) {
		case 'none': {
			return surface;
		}
		case 'anchored':
		case 'surface': {
			return surface.popup;
		}
	}
}

function popupElement(popup: BrnPopoverPopupPart): HTMLElement | null {
	switch (popup.kind) {
		case 'none': {
			return null;
		}
		case 'registered': {
			return popup.element;
		}
	}
}

function popupRegistration(popup: BrnPopoverPopupPart): BrnPopoverPopupRegistration | null {
	switch (popup.kind) {
		case 'none': {
			return null;
		}
		case 'registered': {
			return popup.registration;
		}
	}
}

function surfacePositioner(surface: BrnPopoverSurfaceParts): HTMLElement | null {
	switch (surface.kind) {
		case 'none':
		case 'surface': {
			return null;
		}
		case 'anchored': {
			return surface.positioner;
		}
	}
}

function withPopup(surface: BrnPopoverSurfaceParts, popup: BrnPopoverPopupPart): BrnPopoverSurfaceParts {
	switch (surface.kind) {
		case 'none':
		case 'surface': {
			return popup.kind === 'none' ? { kind: 'none' } : { kind: 'surface', popup };
		}
		case 'anchored': {
			return { kind: 'anchored', positioner: surface.positioner, popup };
		}
	}
}

function withoutPositioner(surface: BrnPopoverSurfaceParts): BrnPopoverSurfaceParts {
	switch (surface.kind) {
		case 'none':
		case 'surface': {
			return surface;
		}
		case 'anchored': {
			return withPopup({ kind: 'none' }, surface.popup);
		}
	}
}

export type BrnPopoverPartEvent = Extract<
	BrnPopoverEvent,
	{ type: 'close-parts-changed' | 'content-removed' | 'content-replaced' | 'portal-registered' }
>;

export interface BrnPopoverPortalRef {
	mount(close: () => void): void;
	unmount(): void;
}

const BRN_NO_HOVER_AREAS: BrnHoverAreasState<HTMLElement> = { kind: 'none' };

export class BrnPopoverRegistry {
	private readonly _surface = signal<BrnPopoverSurfaceParts>({ kind: 'none' });
	private readonly _viewport = signal<BrnPopoverViewportRef | null>(null);
	private readonly _titles = signal<readonly Signal<string>[]>([]);
	private readonly _descriptions = signal<readonly Signal<string>[]>([]);
	private readonly _closeParts = signal(0);
	private readonly _arrow = signal<HTMLElement | null>(null);
	private readonly _hoverAreas = brnProgram({
		initial: BRN_NO_HOVER_AREAS,
		update: nextBrnHoverAreas,
		run: () => undefined,
	});
	private _portal: BrnPopoverPortalRef | null = null;

	public readonly size: BrnPopoverSizer;
	public readonly insides = new BrnPopoverInsides();
	public readonly inline = new BrnPopoverInline((trigger) => this.triggerElement(trigger));
	public readonly anchor = signal<BrnAnchor | null>(null);
	public readonly cutout = signal<HTMLElement | null>(null);
	public readonly content = computed(() => popupElement(surfacePopup(this._surface())));
	public readonly positioner = computed(() => surfacePositioner(this._surface()));
	public readonly placed = computed(() => this.positioner() ?? this.content());
	public readonly hoverArea = computed(() => this.content() ?? brnLatestHoverArea(this._hoverAreas.state()));
	public readonly ownContentId = computed(() => popupRegistration(surfacePopup(this._surface()))?.id());
	public readonly popupInstant = computed(() => popupRegistration(surfacePopup(this._surface()))?.instant() ?? null);
	public readonly positionerClass = computed(
		() => popupRegistration(surfacePopup(this._surface()))?.positionerClass() ?? '',
	);
	public readonly viewport = this._viewport.asReadonly();
	public readonly arrow = this._arrow.asReadonly();
	public readonly titleId = computed(() => this._titles().at(-1)?.() ?? null);
	public readonly descriptionId = computed(() => this._descriptions().at(-1)?.() ?? null);
	public readonly hasClosePart = computed(() => this._closeParts() > 0);
	public readonly disabledTriggers = computed(
		() => new Set([...this._handle().triggers()].filter(([, entry]) => entry.disabled()).map(([id]) => id)),
	);

	public readonly triggerPresses = computed(() => {
		const presses = new Map<BrnTriggerId, BrnTriggerPress>();
		for (const [id, entry] of this._handle().triggers()) presses.set(id, entry.press());
		return presses;
	});

	constructor(
		private readonly _handle: () => BrnPopoverHandle,
		private readonly _defer: (event: () => BrnPopoverPartEvent) => void,
		injector: Injector,
		private readonly _isOpen: () => boolean,
	) {
		this.size = new BrnPopoverSizer({
			injector,
			content: () => this.content(),
			positioner: () => this.positioner(),
			viewport: () => this._viewport(),
		});
	}

	public triggerSettings(): Pick<BrnPopoverContext, 'disabledTriggers' | 'triggerPress'> {
		return { disabledTriggers: this.disabledTriggers(), triggerPress: this.triggerPresses() };
	}

	public portal(): BrnPopoverPortalRef | null {
		return this._portal;
	}

	public triggerTarget(trigger: BrnTriggerId | null): BrnTriggerTarget {
		if (trigger === null) return { kind: 'none' };
		return { kind: this.triggerElement(trigger) === null ? 'unmounted' : 'mounted', trigger };
	}

	public triggerElement(trigger: BrnTriggerId | null): HTMLElement | null {
		const triggers = this._handle().triggers();
		if (trigger !== null) return triggers.get(trigger)?.element ?? null;
		const [first] = triggers.values();
		return first?.element ?? null;
	}

	public closeDelayOf(trigger: BrnTriggerId | null): BrnMs {
		if (trigger === null) return brnMs(0);
		const entry = this._handle().triggers().get(trigger);
		return brnMs(entry === undefined ? 0 : entry.closeDelay());
	}

	public triggerAt(node: EventTarget | null): BrnTriggerId | null {
		if (!(node instanceof Node)) return null;
		let found: { id: BrnTriggerId; element: HTMLElement } | null = null;
		for (const [id, entry] of this._handle().triggers()) {
			if (!entry.element.contains(node)) continue;
			if (found === null || found.element.contains(entry.element)) found = { id, element: entry.element };
		}
		return found === null ? null : found.id;
	}

	public soleTrigger(): BrnTriggerId | undefined {
		const ids = [...this._handle().triggers().keys()];
		return ids.length === 1 ? ids[0] : undefined;
	}

	public triggerElements(): HTMLElement[] {
		return [...this._handle().triggers().values()].map((entry) => entry.element);
	}

	public registerArrow(element: HTMLElement): () => void {
		this._arrow.set(element);
		return () => {
			this._arrow.set(null);
		};
	}

	public registerContent(element: HTMLElement, registration: BrnPopoverPopupRegistration): () => void {
		this._surface.update((surface) => withPopup(surface, { kind: 'registered', element, registration }));
		return () => {
			this._surface.update((surface) => withPopup(surface, { kind: 'none' }));
		};
	}

	public registerHoverArea(element: HTMLElement): () => void {
		this._hoverAreas.send({ type: 'area-added', element });
		return () => {
			this._hoverAreas.send({ type: 'area-removed', element });
		};
	}

	public registerInside(element: HTMLElement): () => void {
		return this.insides.register(element);
	}

	public registerPositioner(positioner: HTMLElement): () => void {
		this._surface.update((surface) => ({ kind: 'anchored', positioner, popup: surfacePopup(surface) }));
		return () => {
			this._surface.update(withoutPositioner);
		};
	}

	public registerViewport(viewport: BrnPopoverViewportRef): () => void {
		if (this._viewport() !== null) throw new Error(BRN_POPOVER_SECOND_VIEWPORT);
		this._viewport.set(viewport);
		this.size.send({ type: 'viewport-registered', open: this._isOpen() });
		return () => {
			this.size.send({ type: 'viewport-removed' });
			this._viewport.set(null);
		};
	}

	public registerPortal(portal: BrnPopoverPortalRef): () => void {
		if (this._portal !== null) throw new Error(BRN_POPOVER_SECOND_PORTAL);
		this._portal = portal;
		this._defer(() => ({ type: 'portal-registered' }));
		return () => {
			this._portal = null;
		};
	}

	public contentGone(): void {
		this._defer(() => ({ type: this._portal === null ? 'content-removed' : 'content-replaced' }));
	}

	public registerTitle(id: Signal<string>): () => void {
		this._titles.update((ids) => [...ids, id]);
		return () => {
			this._titles.update((ids) => ids.filter((other) => other !== id));
		};
	}

	public registerDescription(id: Signal<string>): () => void {
		this._descriptions.update((ids) => [...ids, id]);
		return () => {
			this._descriptions.update((ids) => ids.filter((other) => other !== id));
		};
	}

	public registerClose(): () => void {
		this._closeParts.update((count) => count + 1);
		this._defer(() => ({ type: 'close-parts-changed' }));
		return () => {
			this._closeParts.update((count) => count - 1);
			this._defer(() => ({ type: 'close-parts-changed' }));
		};
	}
}

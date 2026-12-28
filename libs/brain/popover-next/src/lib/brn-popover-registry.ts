import { type Injector, type Signal, computed, signal } from '@angular/core';
import { type BrnMs, brnMs, brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverHandle } from './brn-popover-handle';
import { BrnPopoverInline } from './brn-popover-inline';
import { BrnPopoverInsides } from './brn-popover-insides';
import { BRN_POPOVER_SECOND_PORTAL, BRN_POPOVER_SECOND_VIEWPORT } from './brn-popover-messages';
import { type BrnPopoverSizedViewport, BrnPopoverSizer } from './brn-popover-sizer';
import {
	type BrnPopoverPopupRegistration,
	type BrnPopoverSurfaceParts,
	popupElement,
	popupRegistration,
	surfacePopup,
	surfacePositioner,
	withPopup,
	withoutPositioner,
} from './brn-popover-surface';
import type { BrnAnchor } from './brn-popover-virtual-anchor';
import { type BrnHoverAreasState, brnLatestHoverArea, nextBrnHoverAreas } from './model/brn-popover-hover-areas';
import type { BrnInsideDuring } from './model/brn-popover-insides';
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

export type BrnPopoverPartEvent = Extract<
	BrnPopoverEvent,
	{ type: 'close-parts-changed' | 'content-removed' | 'content-replaced' | 'portal-registered' }
>;

export interface BrnPopoverPortalRef {
	mount(close: () => void): void;
	unmount(): void;
}

const BRN_NO_HOVER_AREAS: BrnHoverAreasState<HTMLElement> = { kind: 'none' };

export interface BrnLabelPart {
	readonly id: Signal<string>;
	readonly element: Element;
}

function lastInPage(parts: readonly BrnLabelPart[]): BrnLabelPart | null {
	return parts.reduce<BrnLabelPart | null>((last, part) => {
		if (last === null) return part;
		const follows = (last.element.compareDocumentPosition(part.element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
		return follows ? part : last;
	}, null);
}

export class BrnPopoverRegistry {
	private readonly _surface = signal<BrnPopoverSurfaceParts>({ kind: 'none' });
	private readonly _viewport = signal<BrnPopoverViewportRef | null>(null);
	private readonly _titles = signal<readonly BrnLabelPart[]>([]);
	private readonly _descriptions = signal<readonly BrnLabelPart[]>([]);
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
	public readonly initialFocus = computed(() => popupRegistration(surfacePopup(this._surface()))?.initialFocus?.());
	public readonly popupInstant = computed(() => popupRegistration(surfacePopup(this._surface()))?.instant() ?? null);
	public readonly positionerClass = computed(
		() => popupRegistration(surfacePopup(this._surface()))?.positionerClass() ?? '',
	);
	public readonly viewport = this._viewport.asReadonly();
	public readonly arrow = this._arrow.asReadonly();
	public readonly titleId = computed(() => lastInPage(this._titles())?.id() ?? null);
	public readonly descriptionId = computed(() => lastInPage(this._descriptions())?.id() ?? null);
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

	public registerInside(element: HTMLElement, during: BrnInsideDuring): () => void {
		return this.insides.register(element, during);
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

	public registerTitle(part: BrnLabelPart): () => void {
		this._titles.update((parts) => [...parts, part]);
		return () => {
			this._titles.update((parts) => parts.filter((other) => other !== part));
		};
	}

	public registerDescription(part: BrnLabelPart): () => void {
		this._descriptions.update((parts) => [...parts, part]);
		return () => {
			this._descriptions.update((parts) => parts.filter((other) => other !== part));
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

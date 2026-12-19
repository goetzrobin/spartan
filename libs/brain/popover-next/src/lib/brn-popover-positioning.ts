import { isPlatformBrowser } from '@angular/common';
import {
	InjectionToken,
	type Injector,
	NgZone,
	PLATFORM_ID,
	type Signal,
	afterRenderEffect,
	computed,
	inject,
	signal,
	untracked,
} from '@angular/core';
import { type AutoUpdateOptions, autoUpdate, computePosition } from '@floating-ui/dom';
import type { BrnPopoverSettingSignals } from './brn-popover-api';
import type { BrnPopoverFloating } from './brn-popover-float-method';
import type { BrnInlineReference } from './brn-popover-inline';
import { type BrnAnchor, brnAnchorElement, brnAnchorGone } from './brn-popover-virtual-anchor';
import { brnPopoverAnchorTrigger } from './model/brn-popover-derived';
import type { BrnPopoverState, BrnTriggerId } from './model/brn-popover-model';
import {
	type BrnFloatMethod,
	type BrnFloatRootBoundary,
	type BrnFloatSettings,
	brnApplyFloat,
	brnFloatIsRtl,
	brnFloatMiddleware,
	brnFloatOptions,
	brnFloatPlacement,
	brnFloatPlatform,
} from './positioning/brn-float';
import type { BrnPlacement } from './positioning/brn-placement';

export type { BrnAnchor } from './brn-popover-virtual-anchor';

export interface BrnPositioningParts {
	readonly content: Signal<HTMLElement | null>;
	readonly positioner: Signal<HTMLElement | null>;
	readonly arrow: Signal<HTMLElement | null>;
	readonly anchor?: Signal<BrnAnchor | null>;
	readonly inline?: { readonly reference: Signal<BrnInlineReference | null> };
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
}

export interface BrnPopoverSurface {
	readonly backdropClass: string;
}

export const BRN_POPOVER_SURFACE = new InjectionToken<BrnPopoverSurface>('BrnPopoverSurface');

export const BRN_POPOVER_ADAPTIVE_ORIGIN = new InjectionToken<boolean>('BrnPopoverAdaptiveOrigin');

export const BRN_POPOVER_ROOT_BOUNDARY = new InjectionToken<BrnFloatRootBoundary>('BrnPopoverRootBoundary');

export type BrnPopoverModal = boolean | 'trap-focus';

export const BRN_POPOVER_MODAL = new InjectionToken<BrnPopoverModal>('BrnPopoverModal');

export function injectBrnModal(modal: () => BrnPopoverModal | undefined): Signal<BrnPopoverModal> {
	const own = { optional: true, self: true } as const;
	const family = inject(BRN_POPOVER_MODAL, own) ?? inject(BRN_POPOVER_SURFACE, own) !== null;
	return computed(() => modal() ?? family);
}

interface BrnFloatElements {
	readonly positioner: HTMLElement;
	readonly popup: HTMLElement | null;
	readonly arrow: HTMLElement | null;
	readonly method: BrnFloatMethod;
	readonly inline: BrnInlineReference | null;
}

interface BrnFollowRequest {
	readonly anchor: BrnAnchor;
	readonly elements: BrnFloatElements;
	readonly settings: BrnFloatSettings;
	readonly trigger: BrnTriggerId | null;
	readonly follows: AutoUpdateOptions;
}

export class BrnPopoverPositioning {
	private readonly _started = signal(false);
	private _shownFor: BrnTriggerId | null | undefined = undefined;
	private readonly _placement = signal<BrnPlacement | null>(null);
	private readonly _browser: boolean;
	private readonly _zone: NgZone;
	private readonly _surface: boolean;
	private readonly _rootBoundary: BrnFloatRootBoundary;

	public readonly placement: Signal<BrnPlacement | null> = this._placement.asReadonly();

	constructor(
		injector: Injector,
		private readonly _settings: BrnPopoverSettingSignals,
		private readonly _parts: BrnPositioningParts,
		private readonly _customAnchor: Signal<BrnAnchor | null | undefined>,
		private readonly _state: Signal<BrnPopoverState>,
		private readonly _trackingDisabled: Signal<boolean>,
		private readonly _floating: BrnPopoverFloating,
	) {
		this._browser = isPlatformBrowser(injector.get(PLATFORM_ID));
		this._zone = injector.get(NgZone);
		this._surface = injector.get(BRN_POPOVER_SURFACE, null, { self: true }) !== null;
		this._rootBoundary = injector.get(BRN_POPOVER_ROOT_BOUNDARY, null, { self: true }) ?? 'viewport';
		afterRenderEffect(
			{
				write: (onCleanup) => {
					const follow = this._request();
					if (follow !== null) onCleanup(this._follow(follow));
				},
			},
			{ injector },
		);
	}

	start(): void {
		this._started.set(true);
		const follow = untracked(() => this._request());
		if (follow !== null) this._placeOnce(follow);
	}

	stop(): void {
		this._started.set(false);
		this._shownFor = undefined;
		this._placement.set(null);
	}

	private _request(): BrnFollowRequest | null {
		const started = this._started();
		const trigger = brnPopoverAnchorTrigger(this._state());
		const own = this._customAnchor() ?? this._parts.anchor?.();
		const anchor = started ? (own ?? this._parts.triggerElement(trigger)) : null;
		const positioner = this._parts.positioner();
		const popup = this._parts.content();
		if (this._surface) return null;
		if (started && anchor === null) positioner?.toggleAttribute('data-anchor-hidden', true);
		const settings = this._options();
		const method = this._floating.method();
		const tracking = !this._trackingDisabled() && method !== 'owned';
		const follows: AutoUpdateOptions = {
			ancestorScroll: tracking,
			elementResize: tracking,
			layoutShift: tracking,
			animationFrame: this._settings.trackPosition(),
		};
		const arrow = this._parts.arrow();
		const inline = this._parts.inline?.reference() ?? null;
		if (!this._browser || anchor === null || positioner === null) return null;
		return { anchor, elements: { positioner, popup, arrow, method, inline }, settings, trigger, follows };
	}

	private _options(): BrnFloatSettings {
		const settings = this._settings;
		return {
			side: settings.side(),
			align: settings.align(),
			sideOffset: settings.sideOffset(),
			alignOffset: settings.alignOffset(),
			collisionPadding: settings.collisionPadding(),
			sideCollision: settings.sideCollision(),
			alignCollision: settings.alignCollision(),
			fallbackAxisSide: settings.fallbackAxisSide(),
			arrowPadding: settings.arrowPadding(),
		};
	}

	private _placeOnce(follow: BrnFollowRequest): void {
		this._updater(follow, () => this._started())();
	}

	private _follow(follow: BrnFollowRequest): () => void {
		const { anchor, elements } = follow;
		const run = { active: true };
		const update = this._updater(follow, () => run.active);
		const stop = this._zone.runOutsideAngular(() => autoUpdate(anchor, elements.positioner, update, follow.follows));
		const stopDirection = this._zone.runOutsideAngular(() =>
			brnOnDirectionChange(elements.positioner.ownerDocument, update),
		);
		return () => {
			run.active = false;
			stop();
			stopDirection();
		};
	}

	private _updater({ anchor, elements, settings, trigger }: BrnFollowRequest, active: () => boolean): () => void {
		const { positioner, popup, arrow, method, inline } = elements;
		return () => {
			const reference = brnAnchorElement(anchor, positioner);
			const rtl = brnFloatIsRtl(positioner, reference);
			const options = brnFloatOptions(settings, rtl);
			const placed = inline === null ? anchor : inline(anchor, trigger, options.side);
			void computePosition(placed, positioner, {
				strategy: 'fixed',
				placement: brnFloatPlacement(options),
				middleware: brnFloatMiddleware(options, arrow, method, this._rootBoundary),
				platform: brnFloatPlatform(reference),
			}).then((result) => {
				if (!active()) return;
				if (brnAnchorGone(anchor)) {
					positioner.toggleAttribute('data-anchor-hidden', true);
					return;
				}
				const revealing = positioner.hasAttribute('data-anchor-hidden');
				this._setPlacement(brnApplyFloat(positioner, result, options.naming, arrow, popup, method));
				if (positioner.hasAttribute('data-anchor-hidden')) return;
				if (revealing && this._shownFor !== undefined && this._shownFor !== trigger) {
					replayEnterAnimation(popup ?? positioner);
				}
				this._shownFor = trigger;
				if (method !== 'owned') return;
				this._zone.run(() => {
					this._floating.positioned();
				});
				const released = untracked(this._floating.method);
				if (released === 'owned') return;
				this._setPlacement(brnApplyFloat(positioner, result, options.naming, arrow, popup, released));
			});
		};
	}

	private _setPlacement(placement: BrnPlacement): void {
		const current = this._placement();
		if (
			current?.side === placement.side &&
			current.physicalSide === placement.physicalSide &&
			current.align === placement.align
		) {
			return;
		}
		this._zone.run(() => {
			this._placement.set(placement);
		});
	}
}

function brnOnDirectionChange(document: Document, changed: () => void): () => void {
	const observer = new MutationObserver(changed);
	observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'], subtree: true });
	return () => {
		observer.disconnect();
	};
}

function replayEnterAnimation(content: HTMLElement): void {
	const name = content.style.getPropertyValue('animation-name');
	const priority = content.style.getPropertyPriority('animation-name');
	content.style.setProperty('animation-name', 'none', 'important');
	void content.offsetWidth;
	content.style.setProperty('animation-name', name, priority);
}

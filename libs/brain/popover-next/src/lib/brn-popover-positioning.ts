import { isPlatformBrowser } from '@angular/common';
import {
	InjectionToken,
	type Injector,
	NgZone,
	PLATFORM_ID,
	type Signal,
	afterRenderEffect,
	inject,
	signal,
} from '@angular/core';
import { type AutoUpdateOptions, autoUpdate, computePosition } from '@floating-ui/dom';
import type { BrnPopoverSettingSignals } from './brn-popover-api';
import { type BrnAnchor, brnAnchorElement, brnAnchorGone } from './brn-popover-virtual-anchor';
import { brnPopoverAnchorTrigger } from './model/brn-popover-derived';
import type { BrnPopoverState, BrnTriggerId } from './model/brn-popover-model';
import {
	type BrnFloatOptions,
	brnApplyFloat,
	brnFloatMiddleware,
	brnFloatPlacement,
	brnFloatPlatform,
} from './positioning/brn-float';
import type { BrnPlacement } from './positioning/brn-placement';

export type { BrnAnchor } from './brn-popover-virtual-anchor';

export interface BrnPositioningParts {
	readonly content: Signal<HTMLElement | null>;
	readonly arrow: Signal<HTMLElement | null>;
	readonly anchor?: Signal<BrnAnchor | null>;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
}

export interface BrnPopoverSurface {
	readonly backdropClass: string;
}

export const BRN_POPOVER_SURFACE = new InjectionToken<BrnPopoverSurface>('BrnPopoverSurface');

export const BRN_POPOVER_MODAL = new InjectionToken<boolean | 'trap-focus'>('BrnPopoverModal');

export function brnModal(): boolean | 'trap-focus' {
	const own = { optional: true, self: true } as const;
	return inject(BRN_POPOVER_MODAL, own) ?? inject(BRN_POPOVER_SURFACE, own) !== null;
}

export class BrnPopoverPositioning {
	private readonly _started = signal(false);
	private _shownFor: BrnTriggerId | null | undefined = undefined;
	private readonly _placement = signal<BrnPlacement | null>(null);
	private readonly _browser: boolean;
	private readonly _zone: NgZone;

	public readonly placement: Signal<BrnPlacement | null> = this._placement.asReadonly();

	constructor(
		injector: Injector,
		private readonly _settings: BrnPopoverSettingSignals,
		private readonly _parts: BrnPositioningParts,
		private readonly _customAnchor: Signal<BrnAnchor | null | undefined>,
		private readonly _state: Signal<BrnPopoverState>,
		private readonly _trackingDisabled: Signal<boolean>,
	) {
		this._browser = isPlatformBrowser(injector.get(PLATFORM_ID));
		this._zone = injector.get(NgZone);
		const surface = injector.get(BRN_POPOVER_SURFACE, null, { self: true }) !== null;
		afterRenderEffect(
			{
				write: (onCleanup) => {
					const started = this._started();
					const trigger = brnPopoverAnchorTrigger(this._state());
					const own = this._customAnchor() ?? this._parts.anchor?.();
					const anchor = started ? (own ?? this._parts.triggerElement(trigger)) : null;
					const content = this._parts.content();
					if (surface) return;
					if (started && anchor === null) content?.toggleAttribute('data-anchor-hidden', true);
					const options = this._options();
					const tracking = !this._trackingDisabled();
					const follows: AutoUpdateOptions = {
						ancestorScroll: tracking,
						elementResize: tracking,
						layoutShift: tracking,
						animationFrame: this._settings.trackPosition(),
					};
					const arrowElement = this._parts.arrow();
					if (!this._browser || anchor === null || content === null) return;
					onCleanup(this._follow(anchor, content, options, arrowElement, trigger, follows));
				},
			},
			{ injector },
		);
	}

	start(): void {
		this._started.set(true);
	}

	stop(): void {
		this._started.set(false);
		this._shownFor = undefined;
		this._placement.set(null);
	}

	private _options(): BrnFloatOptions {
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

	private _follow(
		anchor: BrnAnchor,
		content: HTMLElement,
		options: BrnFloatOptions,
		arrowElement: HTMLElement | null,
		trigger: BrnTriggerId | null,
		follows: AutoUpdateOptions,
	): () => void {
		let active = true;
		const update = () => {
			void computePosition(anchor, content, {
				strategy: 'fixed',
				placement: brnFloatPlacement(options),
				middleware: brnFloatMiddleware(options, arrowElement),
				platform: brnFloatPlatform(brnAnchorElement(anchor, content)),
			}).then((result) => {
				if (!active) return;
				if (brnAnchorGone(anchor)) {
					content.toggleAttribute('data-anchor-hidden', true);
					return;
				}
				const revealing = content.hasAttribute('data-anchor-hidden');
				this._setPlacement(brnApplyFloat(content, result, arrowElement));
				if (content.hasAttribute('data-anchor-hidden')) return;
				if (revealing && this._shownFor !== undefined && this._shownFor !== trigger) replayEnterAnimation(content);
				this._shownFor = trigger;
			});
		};
		const stop = this._zone.runOutsideAngular(() => autoUpdate(anchor, content, update, follows));
		const stopDirection = this._zone.runOutsideAngular(() => brnOnDirectionChange(content.ownerDocument, update));
		return () => {
			active = false;
			stop();
			stopDirection();
		};
	}

	private _setPlacement(placement: BrnPlacement): void {
		const current = this._placement();
		if (current?.side === placement.side && current.align === placement.align) return;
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

import { isPlatformBrowser } from '@angular/common';
import { type Injector, NgZone, PLATFORM_ID, type Signal, afterRenderEffect, signal } from '@angular/core';
import { autoUpdate, computePosition } from '@floating-ui/dom';
import type { BrnPopoverSettingSignals } from './brn-popover-api';
import {
	type BrnFloatOptions,
	brnApplyFloat,
	brnFloatMiddleware,
	brnFloatPlacement,
	brnFloatPlatform,
} from './positioning/brn-float';
import type { BrnPlacement } from './positioning/brn-placement';

export class BrnPopoverPositioning {
	private readonly _anchor = signal<HTMLElement | null>(null);
	private readonly _placement = signal<BrnPlacement | null>(null);
	private readonly _browser: boolean;
	private readonly _zone: NgZone;

	public readonly placement: Signal<BrnPlacement | null> = this._placement.asReadonly();

	constructor(
		injector: Injector,
		private readonly _settings: BrnPopoverSettingSignals,
		private readonly _content: Signal<HTMLElement | null>,
		private readonly _arrow: Signal<HTMLElement | null>,
		private readonly _customAnchor: Signal<HTMLElement | null | undefined>,
	) {
		this._browser = isPlatformBrowser(injector.get(PLATFORM_ID));
		this._zone = injector.get(NgZone);
		afterRenderEffect(
			{
				write: (onCleanup) => {
					const anchor = this._anchor() === null ? null : (this._customAnchor() ?? this._anchor());
					const content = this._content();
					const options = this._options();
					const arrowElement = this._arrow();
					if (!this._browser || anchor === null || content === null) return;
					onCleanup(this._follow(anchor, content, options, arrowElement));
				},
			},
			{ injector },
		);
	}

	start(anchor: HTMLElement | null): void {
		this._anchor.set(anchor);
	}

	stop(): void {
		this._anchor.set(null);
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
		};
	}

	private _follow(
		anchor: HTMLElement,
		content: HTMLElement,
		options: BrnFloatOptions,
		arrowElement: HTMLElement | null,
	): () => void {
		let active = true;
		const update = () => {
			void computePosition(anchor, content, {
				strategy: 'fixed',
				placement: brnFloatPlacement(options),
				middleware: brnFloatMiddleware(options, arrowElement),
				platform: brnFloatPlatform(anchor),
			}).then((result) => {
				if (active) this._setPlacement(brnApplyFloat(content, result, arrowElement));
			});
		};
		const stop = this._zone.runOutsideAngular(() => autoUpdate(anchor, content, update));
		return () => {
			active = false;
			stop();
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

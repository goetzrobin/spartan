import { isPlatformBrowser } from '@angular/common';
import { type Injector, NgZone, PLATFORM_ID, type Signal, afterRenderEffect, signal } from '@angular/core';
import type { BrnPopoverSettingSignals } from './brn-popover-api';
import type { BrnPlacement, BrnRect } from './positioning/brn-placement';
import { type BrnPosition, brnComputePosition } from './positioning/brn-position';
import { brnApplyPosition, brnReadLayout, brnWatchLayout } from './positioning/brn-position-dom';

interface Measured {
	readonly content: HTMLElement;
	readonly position: BrnPosition;
	readonly reference: BrnRect;
}

export class BrnPopoverPositioning {
	private readonly _anchor = signal<HTMLElement | null>(null);
	private readonly _tick = signal(0);
	private readonly _placement = signal<BrnPlacement | null>(null);
	private readonly _browser: boolean;
	private readonly _zone: NgZone;
	private _stopWatching: (() => void) | null = null;

	public readonly placement: Signal<BrnPlacement | null> = this._placement.asReadonly();

	constructor(
		injector: Injector,
		private readonly _settings: BrnPopoverSettingSignals,
		private readonly _content: Signal<HTMLElement | null>,
	) {
		this._browser = isPlatformBrowser(injector.get(PLATFORM_ID));
		this._zone = injector.get(NgZone);
		afterRenderEffect(
			{
				earlyRead: () => this._measure(),
				write: (measured) => {
					this._apply(measured());
				},
			},
			{ injector },
		);
	}

	start(anchor: HTMLElement | null): void {
		this.stop();
		this._anchor.set(anchor);
		const content = this._content();
		if (!this._browser || anchor === null || content === null) return;
		this._stopWatching = this._zone.runOutsideAngular(() =>
			brnWatchLayout(anchor, content, () => {
				this._tick.update((tick) => tick + 1);
			}),
		);
	}

	stop(): void {
		this._stopWatching?.();
		this._stopWatching = null;
		this._anchor.set(null);
		this._placement.set(null);
	}

	private _measure(): Measured | null {
		this._tick();
		const anchor = this._anchor();
		const content = this._content();
		if (anchor === null || content === null) return null;
		const settings = this._settings;
		const layout = brnReadLayout(anchor, content, 'none', 'viewport');
		const position = brnComputePosition({
			...layout,
			arrow: 'none',
			side: settings.side(),
			align: settings.align(),
			sideOffset: settings.sideOffset(),
			alignOffset: settings.alignOffset(),
			collisionPadding: settings.collisionPadding(),
			sideCollision: settings.sideCollision(),
			alignCollision: settings.alignCollision(),
			direction: getComputedStyle(content).direction === 'rtl' ? 'rtl' : 'ltr',
		});
		return { content, position, reference: layout.reference };
	}

	private _apply(measured: Measured | null): void {
		if (measured === null) return;
		brnApplyPosition(measured.content, 'none', measured.position, measured.reference);
		const { side, align } = measured.position;
		const current = this._placement();
		if (current?.side !== side || current.align !== align) this._placement.set({ side, align });
	}
}

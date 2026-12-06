import { DOCUMENT } from '@angular/common';
import { Injectable, InjectionToken, NgZone, type OnDestroy, type Provider, inject } from '@angular/core';

export interface BrnTooltipConfig {
	readonly delay: number;
	readonly closeDelay: number;
	readonly timeout: number;
	readonly disableHoverablePopup: boolean;
}

export const BRN_TOOLTIP_DEFAULTS: BrnTooltipConfig = {
	delay: 600,
	closeDelay: 0,
	timeout: 0,
	disableHoverablePopup: false,
};

const BRN_TOOLTIP_GROUP_TIMEOUT = 400;
const BRN_HAND_BACK_MS = 500;
const BRN_TAB_MS = 100;
const BRN_DISMISS_KEYS = new Set(['Escape', 'Enter', ' ']);

const BRN_TOOLTIP_CONFIG = new InjectionToken<BrnTooltipConfig>('BrnTooltipConfig', {
	providedIn: 'root',
	factory: () => BRN_TOOLTIP_DEFAULTS,
});

export interface BrnTooltipGroupMember {
	isOpen(): boolean;
	closeForSibling(): void;
}

@Injectable()
export class BrnTooltipGroup {
	private readonly _tooltips = new Set<BrnTooltipGroupMember>();
	private _closedAt = Number.NEGATIVE_INFINITY;

	public add(tooltip: BrnTooltipGroupMember): () => void {
		this._tooltips.add(tooltip);
		return () => {
			this._tooltips.delete(tooltip);
		};
	}

	public opened(tooltip: BrnTooltipGroupMember): void {
		for (const other of this._tooltips) {
			if (other !== tooltip) other.closeForSibling();
		}
	}

	public closed(): void {
		this._closedAt = performance.now();
	}

	public warm(timeout: number): boolean {
		if (timeout <= 0) return false;
		return performance.now() - this._closedAt < timeout || [...this._tooltips].some((tooltip) => tooltip.isOpen());
	}
}

export function provideBrnTooltipConfig(config: Partial<BrnTooltipConfig>): Provider {
	return [
		{
			provide: BRN_TOOLTIP_CONFIG,
			useFactory: () => {
				const outer = inject(BRN_TOOLTIP_CONFIG, { skipSelf: true, optional: true }) ?? BRN_TOOLTIP_DEFAULTS;
				const timeout = outer === BRN_TOOLTIP_DEFAULTS ? BRN_TOOLTIP_GROUP_TIMEOUT : outer.timeout;
				return { ...outer, timeout, ...config };
			},
		},
		BrnTooltipGroup,
	];
}

export function injectBrnTooltipConfig(): BrnTooltipConfig {
	return inject(BRN_TOOLTIP_CONFIG);
}

@Injectable({ providedIn: 'root' })
export class BrnTooltipFocusOrigin implements OnDestroy {
	private _last: { key: string | null; at: number } | null = null;
	private readonly _stop: () => void;

	constructor() {
		const document = inject(DOCUMENT);
		const onKey = (event: KeyboardEvent) => {
			this._last = { key: event.key, at: performance.now() };
		};
		const onPointer = () => {
			this._last = { key: null, at: performance.now() };
		};
		inject(NgZone).runOutsideAngular(() => {
			document.addEventListener('keydown', onKey, true);
			document.addEventListener('pointerdown', onPointer, true);
		});
		this._stop = () => {
			document.removeEventListener('keydown', onKey, true);
			document.removeEventListener('pointerdown', onPointer, true);
		};
	}

	public handedBack(leftTo: EventTarget | null): boolean {
		const last = this._last;
		const age = last === null ? Number.POSITIVE_INFINITY : performance.now() - last.at;
		if (last?.key === 'Tab' && age < BRN_TAB_MS) return false;
		if (last !== null && age < BRN_HAND_BACK_MS && (last.key === null || BRN_DISMISS_KEYS.has(last.key))) return true;
		return leftTo instanceof Node && !leftTo.isConnected;
	}

	ngOnDestroy(): void {
		this._stop();
	}
}

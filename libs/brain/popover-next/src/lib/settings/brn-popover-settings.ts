import { InjectionToken, type Provider, inject } from '@angular/core';
import { type BrnPx, brnPx } from '@spartan-ng/brain/core';
import type { BrnScrollBehavior } from '../model/brn-popover-model';
import type {
	BrnAlign,
	BrnAlignCollision,
	BrnFallbackAxisSide,
	BrnOffset,
	BrnSideCollision,
	BrnSideSetting,
} from '../positioning/brn-placement';

export type { BrnScrollBehavior } from '../model/brn-popover-model';

export interface BrnPopoverSettings {
	readonly side: BrnSideSetting;
	readonly align: BrnAlign;
	readonly sideOffset: BrnOffset;
	readonly alignOffset: BrnOffset;
	readonly collisionPadding: BrnPx;
	readonly sideCollision: BrnSideCollision;
	readonly alignCollision: BrnAlignCollision;
	readonly fallbackAxisSide: BrnFallbackAxisSide;
	readonly arrowPadding: BrnPx;
	readonly trackPosition: boolean;
	readonly scrollBehavior: BrnScrollBehavior;
}

export type BrnPopoverSetting = keyof BrnPopoverSettings;

export type BrnPopoverOptions = {
	readonly [Key in BrnPopoverSetting]?: (below: BrnPopoverSettings[Key]) => BrnPopoverSettings[Key];
};

export const BRN_POPOVER_SETTINGS: readonly BrnPopoverSetting[] = [
	'side',
	'align',
	'sideOffset',
	'alignOffset',
	'collisionPadding',
	'sideCollision',
	'alignCollision',
	'fallbackAxisSide',
	'arrowPadding',
	'trackPosition',
	'scrollBehavior',
];

export const BRN_POPOVER_DEFAULTS: BrnPopoverSettings = {
	side: 'bottom',
	align: 'center',
	sideOffset: 0,
	alignOffset: 0,
	collisionPadding: brnPx(5),
	sideCollision: 'flip',
	alignCollision: 'flip',
	fallbackAxisSide: 'none',
	arrowPadding: brnPx(5),
	trackPosition: false,
	scrollBehavior: 'reposition',
};

const BRN_POPOVER_CONFIG = new InjectionToken<BrnPopoverSettings>('BrnPopoverConfig', {
	providedIn: 'root',
	factory: () => BRN_POPOVER_DEFAULTS,
});

export function provideBrnPopoverConfig(config: Partial<BrnPopoverSettings>): Provider {
	return {
		provide: BRN_POPOVER_CONFIG,
		useFactory: () => ({
			...(inject(BRN_POPOVER_CONFIG, { skipSelf: true, optional: true }) ?? BRN_POPOVER_DEFAULTS),
			...config,
		}),
	};
}

export function injectBrnPopoverConfig(): BrnPopoverSettings {
	return inject(BRN_POPOVER_CONFIG);
}

export interface BrnPopoverLayer {
	readonly options: BrnPopoverOptions;
	readonly overridable: ReadonlySet<BrnPopoverSetting> | 'all';
	readonly name: string;
}

interface BrnPopoverLock {
	readonly allowed: ReadonlySet<BrnPopoverSetting>;
	readonly by: string;
}

function lockOf(layers: readonly BrnPopoverLayer[]): BrnPopoverLock | null {
	let lock: BrnPopoverLock | null = null;
	for (const layer of layers) {
		if (layer.overridable === 'all') continue;
		const previous: ReadonlySet<BrnPopoverSetting> | undefined = lock?.allowed;
		const allows = layer.overridable;
		const allowed: ReadonlySet<BrnPopoverSetting> = new Set(
			BRN_POPOVER_SETTINGS.filter((key) => allows.has(key) && (previous === undefined || previous.has(key))),
		);
		lock = { allowed, by: layer.name };
	}
	return lock;
}

export function brnCheckLayer(layers: readonly BrnPopoverLayer[], next: BrnPopoverLayer): void {
	const lock = lockOf(layers);
	if (lock === null) return;
	for (const key of BRN_POPOVER_SETTINGS) {
		if (next.options[key] !== undefined && !lock.allowed.has(key)) {
			const allowed = [...lock.allowed].join(', ') || 'nothing';
			throw new Error(
				`BrnPopover: ${next.name} sets "${key}", but ${lock.by} does not allow it. ${lock.by} allows only ${allowed}. ` +
					`Fix: remove \`${key}\` from the settings of ${next.name}.`,
			);
		}
	}
}

export function brnResolveSetting<Key extends BrnPopoverSetting>(
	key: Key,
	config: BrnPopoverSettings,
	layers: readonly BrnPopoverLayer[],
	fromTemplate: BrnPopoverSettings[Key] | undefined,
): BrnPopoverSettings[Key] {
	if (fromTemplate !== undefined) return fromTemplate;
	let value = config[key];
	for (const layer of layers) {
		const change = layer.options[key];
		if (change !== undefined) value = change(value);
	}
	return value;
}

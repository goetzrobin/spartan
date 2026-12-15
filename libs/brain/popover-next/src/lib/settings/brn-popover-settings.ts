import type { Provider } from '@angular/core';
import { type BrnConfigLayer, type BrnPx, brnConfig, brnPx } from '@spartan-ng/brain/core';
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

export interface BrnPopoverConfig {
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

export type BrnPopoverSetting = keyof BrnPopoverConfig;

export type BrnPopoverOptions = {
	readonly [Key in BrnPopoverSetting]?: (below: BrnPopoverConfig[Key]) => BrnPopoverConfig[Key];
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

export const BRN_POPOVER_DEFAULTS: BrnPopoverConfig = {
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

const popoverConfig = brnConfig<BrnPopoverConfig>('BrnPopoverConfig', BRN_POPOVER_DEFAULTS);

export function provideBrnPopoverConfig(config: Partial<BrnPopoverConfig>): Provider {
	return popoverConfig.provide(config);
}

export function provideBrnPopoverConfigLayer(layer: () => BrnConfigLayer<BrnPopoverConfig>): Provider {
	return popoverConfig.provideLayer(layer);
}

export function injectBrnPopoverConfig(): BrnPopoverConfig {
	return popoverConfig.inject();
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
	config: BrnPopoverConfig,
	layers: readonly BrnPopoverLayer[],
	fromTemplate: BrnPopoverConfig[Key] | undefined,
): BrnPopoverConfig[Key] {
	if (fromTemplate !== undefined) return fromTemplate;
	let value = config[key];
	for (const layer of layers) {
		const change = layer.options[key];
		if (change !== undefined) value = change(value);
	}
	return value;
}

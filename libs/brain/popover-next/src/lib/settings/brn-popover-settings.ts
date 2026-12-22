import type { Provider } from '@angular/core';
import { type BrnConfigLayer, type BrnPx, brnLayeredConfig, brnPx } from '@spartan-ng/brain/core';
import type { BrnScrollBehavior } from '../model/brn-popover-model';
import type { BrnOutsidePressSetting } from '../model/brn-popover-outside-press';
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
	readonly outsidePress: BrnOutsidePressSetting;
}

export type BrnPopoverSetting = keyof BrnPopoverConfig;

export type BrnPopoverSettingInput<Key extends BrnPopoverSetting> = BrnPopoverConfig[Key] | undefined;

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
	'outsidePress',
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
	outsidePress: 'component',
};

const popoverConfig = brnLayeredConfig<BrnPopoverConfig>('BrnPopoverConfig', BRN_POPOVER_DEFAULTS);

export function provideBrnPopoverConfig(config: Partial<BrnPopoverConfig>): Provider {
	return popoverConfig.provide(config);
}

export function provideBrnPopoverConfigLayer(layer: () => BrnConfigLayer<BrnPopoverConfig>): Provider {
	return popoverConfig.provideLayer(layer);
}

export function injectBrnPopoverOwnConfig(): Partial<BrnPopoverConfig> {
	return popoverConfig.injectOwn();
}

export function injectBrnPopoverConfig(): BrnPopoverConfig {
	return popoverConfig.inject();
}

export interface BrnPopoverOverride {
	readonly options: BrnPopoverOptions;
	readonly overridable: ReadonlySet<BrnPopoverSetting> | 'all';
	readonly name: string;
}

interface BrnPopoverLock {
	readonly allowed: ReadonlySet<BrnPopoverSetting>;
	readonly by: string;
}

function lockOf(overrides: readonly BrnPopoverOverride[]): BrnPopoverLock | null {
	let lock: BrnPopoverLock | null = null;
	for (const override of overrides) {
		if (override.overridable === 'all') continue;
		const previous: ReadonlySet<BrnPopoverSetting> | undefined = lock?.allowed;
		const allows = override.overridable;
		const allowed: ReadonlySet<BrnPopoverSetting> = new Set(
			BRN_POPOVER_SETTINGS.filter((key) => allows.has(key) && (previous === undefined || previous.has(key))),
		);
		lock = { allowed, by: override.name };
	}
	return lock;
}

export function brnCheckOverride(overrides: readonly BrnPopoverOverride[], next: BrnPopoverOverride): void {
	const lock = lockOf(overrides);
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
	overrides: readonly BrnPopoverOverride[],
	fromTemplate: BrnPopoverConfig[Key] | undefined,
): BrnPopoverConfig[Key] {
	if (fromTemplate !== undefined) return fromTemplate;
	let value = config[key];
	for (const override of overrides) {
		const change = override.options[key];
		if (change !== undefined) value = change(value);
	}
	return value;
}

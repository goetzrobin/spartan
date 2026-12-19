import type { Provider } from '@angular/core';
import { type BrnConfigLayer, type BrnMs, brnLayeredConfig, brnMs } from '@spartan-ng/brain/core';

export interface BrnMenubarConfig {
	readonly cooldown: number;
}

const BRN_MENUBAR_DEFAULTS: BrnMenubarConfig = { cooldown: 0 };

const menubarConfig = brnLayeredConfig<BrnMenubarConfig>('BrnMenubarConfig', BRN_MENUBAR_DEFAULTS);

export function provideBrnMenubarConfig(config: Partial<BrnMenubarConfig>): Provider {
	return menubarConfig.provide(config);
}

export function provideBrnMenubarConfigLayer(layer: () => BrnConfigLayer<BrnMenubarConfig>): Provider {
	return menubarConfig.provideLayer(layer);
}

export function injectBrnMenubarConfig(): BrnMenubarConfig {
	return menubarConfig.inject();
}

function cooldownError(value: unknown): Error {
	return new Error(
		`BrnMenubar: cooldown must be false or 0 or more milliseconds, got "${String(value)}". ` +
			'The cooldown is how long after one menu closes a hovered sibling trigger opens its menu at once. ' +
			'Fix: set `cooldown` to `0` or `false` to turn it off, or to a number of milliseconds.',
	);
}

export function brnMenubarCooldownInput(value: unknown): BrnMs | undefined {
	if (value === undefined || value === null || value === '') return undefined;
	if (value === false) return brnMs(0);
	if (typeof value !== 'number' && typeof value !== 'string') throw cooldownError(value);
	const ms = Number(value);
	if (!Number.isFinite(ms) || ms < 0) throw cooldownError(value);
	return brnMs(ms);
}

export function brnMenubarCooldown(value: number): BrnMs {
	return brnMenubarCooldownInput(value) ?? brnMs(0);
}

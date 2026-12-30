import type { Provider } from '@angular/core';
import { type BrnConfigLayer, brnConfig } from '@spartan-ng/brain/core';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';
import { type BrnSelectConfig, provideBrnSelectConfigLayer } from '@spartan-ng/brain/select-next';

export type HlmSelectConfig = Partial<BrnPopoverConfig & BrnSelectConfig>;

const HLM_SELECT_DEFAULTS: HlmSelectConfig = { sideOffset: 4 };

const selectConfig = brnConfig<HlmSelectConfig>('HlmSelectConfig', HLM_SELECT_DEFAULTS);

function popoverKeys(config: HlmSelectConfig): Partial<BrnPopoverConfig> {
	const { itemsMounted, hiddenInputFocusable, modal, ...popover } = config;
	return itemsMounted === undefined && hiddenInputFocusable === undefined && modal === undefined ? config : popover;
}

function selectKeys(config: HlmSelectConfig): Partial<BrnSelectConfig> {
	const { itemsMounted, hiddenInputFocusable, modal } = config;
	return {
		...(itemsMounted === undefined ? {} : { itemsMounted }),
		...(hiddenInputFocusable === undefined ? {} : { hiddenInputFocusable }),
		...(modal === undefined ? {} : { modal }),
	};
}

function popoverLayer(): BrnConfigLayer<BrnPopoverConfig> {
	const { set, defaults } = selectConfig.injectLayer();
	return { set: popoverKeys(set), defaults: popoverKeys(defaults) };
}

function selectLayer(): BrnConfigLayer<BrnSelectConfig> {
	const { set, defaults } = selectConfig.injectLayer();
	return { set: selectKeys(set), defaults: selectKeys(defaults) };
}

export function provideHlmSelectConfig(config: HlmSelectConfig): Provider {
	return selectConfig.provide(config);
}

export function provideHlmSelectConfigLayer(): Provider[] {
	return [provideBrnPopoverConfigLayer(popoverLayer), provideBrnSelectConfigLayer(selectLayer)];
}

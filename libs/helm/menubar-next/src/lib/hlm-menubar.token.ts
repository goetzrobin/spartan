import type { Provider } from '@angular/core';
import { type BrnConfigLayer, brnConfig } from '@spartan-ng/brain/core';
import { type BrnMenubarConfig, provideBrnMenubarConfigLayer } from '@spartan-ng/brain/menubar-next';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';

export type HlmMenubarConfig = Partial<BrnPopoverConfig> & Partial<BrnMenubarConfig>;

const HLM_MENUBAR_DEFAULTS: HlmMenubarConfig = { sideOffset: 8, alignOffset: -4 };
const HLM_MENUBAR_SUB_DEFAULTS: HlmMenubarConfig = { alignOffset: -4 };

const menubarConfig = brnConfig<HlmMenubarConfig>('HlmMenubarConfig', HLM_MENUBAR_DEFAULTS);

function popoverPart(config: HlmMenubarConfig): Partial<BrnPopoverConfig> {
	const { cooldown, ...popover } = config;
	return popover;
}

function menubarPart(config: HlmMenubarConfig): Partial<BrnMenubarConfig> {
	return config.cooldown === undefined ? {} : { cooldown: config.cooldown };
}

function layerOf<Part extends object>(part: (config: HlmMenubarConfig) => Partial<Part>): () => BrnConfigLayer<Part> {
	return () => {
		const { set, defaults } = menubarConfig.injectLayer();
		return { set: part(set), defaults: part(defaults) };
	};
}

export function provideHlmMenubarConfig(config: HlmMenubarConfig): Provider {
	return menubarConfig.provide(config);
}

export function provideHlmMenubarConfigLayer(): Provider {
	return provideBrnPopoverConfigLayer(layerOf(popoverPart));
}

export function provideHlmMenubarTriggerConfigLayer(): Provider {
	return provideBrnMenubarConfigLayer(layerOf(menubarPart));
}

export function provideHlmMenubarSubConfigLayer(): Provider {
	return provideBrnPopoverConfigLayer(() => ({ set: {}, defaults: HLM_MENUBAR_SUB_DEFAULTS }));
}

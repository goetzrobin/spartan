import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';

export type HlmMenubarConfig = Partial<BrnPopoverConfig>;

const HLM_MENUBAR_DEFAULTS: HlmMenubarConfig = { sideOffset: 8, alignOffset: -4 };
const HLM_MENUBAR_SUB_DEFAULTS: HlmMenubarConfig = { alignOffset: -4 };

const menubarConfig = brnConfig<HlmMenubarConfig>('HlmMenubarConfig', HLM_MENUBAR_DEFAULTS);

export function provideHlmMenubarConfig(config: HlmMenubarConfig): Provider {
	return menubarConfig.provide(config);
}

export function provideHlmMenubarConfigLayer(): Provider {
	return provideBrnPopoverConfigLayer(menubarConfig.injectLayer);
}

export function provideHlmMenubarSubConfigLayer(): Provider {
	return provideBrnPopoverConfigLayer(() => ({ set: {}, defaults: HLM_MENUBAR_SUB_DEFAULTS }));
}

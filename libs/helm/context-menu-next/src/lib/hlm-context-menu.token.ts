import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { type BrnMenuConfig, provideBrnMenuConfigLayer } from '@spartan-ng/brain/menu-next';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';

export type HlmContextMenuConfig = Partial<BrnPopoverConfig> & Partial<BrnMenuConfig>;

const HLM_CONTEXT_MENU_DEFAULTS: HlmContextMenuConfig = {};
const HLM_CONTEXT_MENU_SUB_DEFAULTS: HlmContextMenuConfig = { alignOffset: -4 };

const contextMenuConfig = brnConfig<HlmContextMenuConfig>('HlmContextMenuConfig', HLM_CONTEXT_MENU_DEFAULTS);

export function provideHlmContextMenuConfig(config: HlmContextMenuConfig): Provider {
	return contextMenuConfig.provide(config);
}

export function provideHlmContextMenuConfigLayer(): Provider {
	return provideBrnPopoverConfigLayer(contextMenuConfig.injectLayer);
}

export function provideHlmContextMenuSubConfigLayer(): Provider {
	return provideBrnPopoverConfigLayer(() => ({ set: {}, defaults: HLM_CONTEXT_MENU_SUB_DEFAULTS }));
}

export function provideHlmContextMenuSubTriggerConfigLayer(): Provider {
	return provideBrnMenuConfigLayer(contextMenuConfig.injectLayer);
}

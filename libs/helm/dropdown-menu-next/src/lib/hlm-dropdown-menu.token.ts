import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { type BrnMenuConfig, provideBrnMenuConfigLayer } from '@spartan-ng/brain/menu-next';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';

export type HlmDropdownMenuConfig = Partial<BrnPopoverConfig> & Partial<BrnMenuConfig>;

const HLM_DROPDOWN_MENU_DEFAULTS: HlmDropdownMenuConfig = { align: 'start', sideOffset: 4 };
const HLM_DROPDOWN_MENU_SUB_DEFAULTS: HlmDropdownMenuConfig = { alignOffset: -4 };

const dropdownMenuConfig = brnConfig<HlmDropdownMenuConfig>('HlmDropdownMenuConfig', HLM_DROPDOWN_MENU_DEFAULTS);

export function provideHlmDropdownMenuConfig(config: HlmDropdownMenuConfig): Provider {
	return dropdownMenuConfig.provide(config);
}

export function provideHlmDropdownMenuConfigLayer(): Provider {
	return provideBrnPopoverConfigLayer(dropdownMenuConfig.injectLayer);
}

export function provideHlmDropdownMenuSubConfigLayer(): Provider {
	return provideBrnPopoverConfigLayer(() => ({ set: {}, defaults: HLM_DROPDOWN_MENU_SUB_DEFAULTS }));
}

export function provideHlmDropdownMenuSubTriggerConfigLayer(): Provider {
	return provideBrnMenuConfigLayer(dropdownMenuConfig.injectLayer);
}

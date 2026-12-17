import { computed, type Provider, type Signal } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';

export interface HlmPaginationConfig {
	readonly totalItemsLabel: string;
	readonly pagesLabel: string;
	readonly firstLabel: string;
	readonly firstAriaLabel: string;
	readonly previousLabel: string;
	readonly previousAriaLabel: string;
	readonly nextLabel: string;
	readonly nextAriaLabel: string;
	readonly lastLabel: string;
	readonly lastAriaLabel: string;
	readonly pageSizeAriaLabel: string;
}

const HLM_PAGINATION_DEFAULTS: HlmPaginationConfig = {
	totalItemsLabel: 'total items',
	pagesLabel: 'pages',
	firstLabel: 'First',
	firstAriaLabel: 'Go to first page',
	previousLabel: 'Previous',
	previousAriaLabel: 'Go to previous page',
	nextLabel: 'Next',
	nextAriaLabel: 'Go to next page',
	lastLabel: 'Last',
	lastAriaLabel: 'Go to last page',
	pageSizeAriaLabel: 'Items per page',
};

const paginationConfig = brnConfig<HlmPaginationConfig>('HlmPaginationNextConfig', HLM_PAGINATION_DEFAULTS);

export function provideHlmPaginationConfig(config: Partial<HlmPaginationConfig>): Provider {
	return paginationConfig.provide(config);
}

export function injectHlmPaginationConfig(): HlmPaginationConfig {
	return paginationConfig.inject();
}

export type HlmPaginationInputs = {
	readonly [Key in keyof HlmPaginationConfig]?: () => HlmPaginationConfig[Key] | undefined;
};

export type HlmPaginationSettings = {
	readonly [Key in keyof HlmPaginationConfig]: Signal<HlmPaginationConfig[Key]>;
};

export function injectHlmPaginationSettings(inputs: HlmPaginationInputs): HlmPaginationSettings {
	const config = injectHlmPaginationConfig();
	const setting = (key: keyof HlmPaginationConfig) => computed(() => inputs[key]?.() ?? config[key]);
	return {
		totalItemsLabel: setting('totalItemsLabel'),
		pagesLabel: setting('pagesLabel'),
		firstLabel: setting('firstLabel'),
		firstAriaLabel: setting('firstAriaLabel'),
		previousLabel: setting('previousLabel'),
		previousAriaLabel: setting('previousAriaLabel'),
		nextLabel: setting('nextLabel'),
		nextAriaLabel: setting('nextAriaLabel'),
		lastLabel: setting('lastLabel'),
		lastAriaLabel: setting('lastAriaLabel'),
		pageSizeAriaLabel: setting('pageSizeAriaLabel'),
	};
}

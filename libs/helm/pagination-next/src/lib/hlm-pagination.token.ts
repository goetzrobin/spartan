import { inject, InjectionToken, type ValueProvider } from '@angular/core';

export interface HlmPaginationConfig {
	totalItemsLabel: string;
	pagesLabel: string;
	firstLabel: string;
	firstAriaLabel: string;
	previousLabel: string;
	previousAriaLabel: string;
	nextLabel: string;
	nextAriaLabel: string;
	lastLabel: string;
	lastAriaLabel: string;
	pageSizeAriaLabel: string;
}

const defaultConfig: HlmPaginationConfig = {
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

const HlmPaginationConfigToken = new InjectionToken<HlmPaginationConfig>('HlmPaginationNextConfig');

export function provideHlmPaginationConfig(config: Partial<HlmPaginationConfig>): ValueProvider {
	return { provide: HlmPaginationConfigToken, useValue: { ...defaultConfig, ...config } };
}

export function injectHlmPaginationConfig(): HlmPaginationConfig {
	return inject(HlmPaginationConfigToken, { optional: true }) ?? defaultConfig;
}

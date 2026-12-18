import { isPlatformServer } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import type { BrnFormatLocale, BrnRenderPlatform } from './model/brn-progress-locale';
import type { BrnRangeText } from './model/brn-progress-text';

export type BrnLocale = Intl.LocalesArgument;

export function injectBrnProgressRenderPlatform(): BrnRenderPlatform {
	return isPlatformServer(inject(PLATFORM_ID)) ? 'server' : 'browser';
}

function formatterOf(locale: BrnFormatLocale<BrnLocale>, options: Intl.NumberFormatOptions): Intl.NumberFormat {
	switch (locale.kind) {
		case 'runtime': {
			return new Intl.NumberFormat(undefined, options);
		}
		case 'fixed': {
			return new Intl.NumberFormat(locale.locale, options);
		}
	}
}

export function brnFormatRangeText(text: BrnRangeText, locale: BrnFormatLocale<BrnLocale>): string {
	switch (text.kind) {
		case 'empty': {
			return '';
		}
		case 'number': {
			return formatterOf(locale, text.options).format(text.value);
		}
	}
}

export function brnOptionalNumber(value: unknown): number | null {
	return value === null || value === undefined ? null : Number(value);
}

export const BRN_SERVER_FORMAT_LOCALE = 'en-US';

export type BrnRenderPlatform = 'server' | 'browser';

export type BrnFormatLocale<Locale> =
	{ readonly kind: 'runtime' } | { readonly kind: 'fixed'; readonly locale: Locale | typeof BRN_SERVER_FORMAT_LOCALE };

export function brnFormatLocaleOf<Locale>(locale: Locale | null, platform: BrnRenderPlatform): BrnFormatLocale<Locale> {
	if (locale !== null) return { kind: 'fixed', locale };
	switch (platform) {
		case 'server': {
			return { kind: 'fixed', locale: BRN_SERVER_FORMAT_LOCALE };
		}
		case 'browser': {
			return { kind: 'runtime' };
		}
	}
}

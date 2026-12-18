import { BrnSeparator } from './lib/brn-separator';

export * from './lib/brn-separator';
export {
	BRN_SEPARATOR_DEFAULTS,
	provideBrnSeparatorConfig,
	type BrnSeparatorConfig,
	type BrnSeparatorOrientation,
	type BrnSeparatorSettings,
} from './lib/brn-separator.token';

export const BrnSeparatorImports = [BrnSeparator] as const;

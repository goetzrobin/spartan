import { type BrnFilterMatching, brnFilterContains } from '@spartan-ng/brain/core/pure';

export type BrnFilterFn = (itemText: string, query: string) => boolean;

export function brnFilterMatchingOf(
	filter: BrnFilterFn | null | undefined,
	locale: Intl.LocalesArgument,
): BrnFilterMatching {
	if (filter === null) return { kind: 'off' };
	if (filter !== undefined) return { kind: 'test', test: (text, query) => filter(text, query) };
	return { kind: 'test', test: brnFilterContains(new Intl.Collator(locale, { usage: 'search', sensitivity: 'base' })) };
}

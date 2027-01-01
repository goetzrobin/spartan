import { brnFilterContains, brnFilterItemMatched } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnMenuFilterStateOf } from './brn-menu-derived';
import { afterFrom, type TestEvent } from './brn-menu-table-fixture.test';
import { entryOf, filtered, virtually } from './brn-menu-virtual-table-fixture.test';

const matchingFor = (locale: string): TestEvent => {
	const test = brnFilterContains(new Intl.Collator(locale, { usage: 'search', sensitivity: 'base' }));
	return filtered({ type: 'matching-input-changed', matching: { kind: 'test', test } });
};

describe('the locale of a filterable menu', () => {
	it('gives each locale its own matches, also when it changes back [menu-782]', () => {
		const english = virtually(
			matchingFor('en'),
			filtered({ type: 'item-registered', entry: entryOf('a', 'Räume') }),
			{ type: 'opened', input: 'keyboard' },
			filtered({ type: 'value-changed', value: 'raum' }),
			{ type: 'items-settled' },
		);
		const swedish = afterFrom(english, matchingFor('sv'), { type: 'items-settled' });
		const englishAgain = afterFrom(swedish, matchingFor('en'), { type: 'items-settled' });
		const shown = [english, swedish, englishAgain].map((state) =>
			brnFilterItemMatched(brnMenuFilterStateOf(state), 'a'),
		);
		expect(shown).toEqual([true, false, true]);
	});
});

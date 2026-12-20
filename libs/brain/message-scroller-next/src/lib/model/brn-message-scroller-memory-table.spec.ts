import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { memoryColumns, memoryOutcome, memoryRows } from './brn-message-scroller-memory-fixture.test';
import { observerRows } from './brn-message-scroller-submachine-fixture.test';

const table: Record<keyof typeof memoryRows, Record<keyof typeof memoryColumns, string>> = {
	'target/none': {
		'message-registered': 'target none | prepend none | opening applied | observe,start-timer',
		'content-changed/prepended': 'target none | prepend captured | opening applied | ',
		scrolled: 'target none | prepend captured | opening applied | start-timer',
		'spacer-mounted/empty': 'target none | prepend none | opening applied | start-timer',
		'content-attached': 'target none | prepend none | opening pending | start-timer',
		'scroll-to-message-requested/missing': 'target none | prepend none | opening applied | ',
		'settings-changed/position': 'target none | prepend none | opening applied | scroll-viewport,start-timer',
	},
	'target/queued': {
		'message-registered': 'target queued | prepend none | opening applied | observe,start-timer',
		'content-changed/prepended': 'target queued | prepend captured | opening applied | ',
		scrolled: 'target queued | prepend captured | opening applied | start-timer',
		'spacer-mounted/empty': 'target queued | prepend none | opening applied | start-timer',
		'content-attached': 'target none | prepend none | opening pending | start-timer',
		'scroll-to-message-requested/missing': 'target queued | prepend none | opening applied | ',
		'settings-changed/position': 'target queued | prepend none | opening applied | scroll-viewport,start-timer',
	},
	'prepend/none': {
		'message-registered': 'target none | prepend none | opening applied | observe,start-timer',
		'content-changed/prepended': 'target none | prepend captured | opening applied | ',
		scrolled: 'target none | prepend captured | opening applied | start-timer',
		'spacer-mounted/empty': 'target none | prepend none | opening applied | start-timer',
		'content-attached': 'target none | prepend none | opening pending | start-timer',
		'scroll-to-message-requested/missing': 'target none | prepend none | opening applied | ',
		'settings-changed/position': 'target none | prepend none | opening applied | scroll-viewport,start-timer',
	},
	'prepend/captured': {
		'message-registered': 'target none | prepend captured | opening applied | observe,start-timer',
		'content-changed/prepended': 'target none | prepend captured | opening applied | scroll-viewport,start-timer',
		scrolled: 'target none | prepend captured | opening applied | start-timer',
		'spacer-mounted/empty': 'target none | prepend none | opening applied | start-timer',
		'content-attached': 'target none | prepend none | opening pending | start-timer',
		'scroll-to-message-requested/missing': 'target none | prepend captured | opening applied | ',
		'settings-changed/position': 'target none | prepend captured | opening applied | scroll-viewport,start-timer',
	},
	'opening/pending': {
		'message-registered': 'target none | prepend none | opening pending | observe,start-timer',
		'content-changed/prepended': 'target none | prepend captured | opening pending | ',
		scrolled: 'target none | prepend captured | opening pending | start-timer',
		'spacer-mounted/empty': 'target none | prepend none | opening waiting | start-timer',
		'content-attached': 'target none | prepend none | opening pending | start-timer',
		'scroll-to-message-requested/missing': 'target none | prepend none | opening pending | ',
		'settings-changed/position': 'target none | prepend none | opening applied | scroll-viewport,start-timer',
	},
	'opening/waiting': {
		'message-registered': 'target none | prepend none | opening waiting | observe,start-timer',
		'content-changed/prepended': 'target none | prepend captured | opening waiting | ',
		scrolled: 'target none | prepend captured | opening waiting | start-timer',
		'spacer-mounted/empty': 'target none | prepend none | opening waiting | start-timer',
		'content-attached': 'target none | prepend none | opening pending | start-timer',
		'scroll-to-message-requested/missing': 'target none | prepend none | opening waiting | ',
		'settings-changed/position': 'target none | prepend none | opening applied | scroll-viewport,start-timer',
	},
	'opening/applied': {
		'message-registered': 'target none | prepend none | opening applied | observe,start-timer',
		'content-changed/prepended': 'target none | prepend captured | opening applied | ',
		scrolled: 'target none | prepend captured | opening applied | start-timer',
		'spacer-mounted/empty': 'target none | prepend none | opening applied | start-timer',
		'content-attached': 'target none | prepend none | opening pending | start-timer',
		'scroll-to-message-requested/missing': 'target none | prepend none | opening applied | ',
		'settings-changed/position': 'target none | prepend none | opening applied | scroll-viewport,start-timer',
	},
};

function declared(source: string, union: string): string[] {
	const start = source.search(new RegExp(`export type ${union}\\b`));
	if (start === -1) throw new Error(`${union} is not declared as a union in brn-message-scroller-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	return [...new Set([...block.matchAll(/\bkind: '([^']+)'/g)].map((match) => match[1] ?? ''))].sort();
}

function kindsOf(prefix: string): string[] {
	return Object.keys(memoryRows)
		.filter((row) => row.startsWith(`${prefix}/`))
		.map((row) => row.slice(prefix.length + 1))
		.sort();
}

describe('message scroller memory table', () => {
	for (const row of Object.keys(table) as (keyof typeof memoryRows)[]) {
		for (const column of Object.keys(table[row]) as (keyof typeof memoryColumns)[]) {
			test(`${row} / ${column}`, () => {
				expect(memoryOutcome(memoryRows[row], memoryColumns[column])).toBe(table[row][column]);
			});
		}
	}

	it('has a row for every kind of the pending target, the prepend anchor, the opening and the observer', async () => {
		const source = await commands.readFile('message-scroller-next/src/lib/model/brn-message-scroller-model.ts');
		expect(kindsOf('target')).toEqual(declared(source, 'BrnMessageScrollerPendingTarget'));
		expect(kindsOf('prepend')).toEqual(declared(source, 'BrnMessageScrollerPrependAnchor'));
		expect(kindsOf('opening')).toEqual(declared(source, 'BrnMessageScrollerOpening'));
		expect(
			Object.keys(observerRows)
				.filter((row) => row !== 'off')
				.sort(),
		).toEqual(declared(source, 'BrnMessageScrollerObserver'));
	});
});

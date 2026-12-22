import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { type ColumnName, columns, outcomeOf, type Row, starts } from './brn-message-scroller-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	'following-bottom': {
		'settings-changed': 'following-bottom |  | true',
		'settings-changed/auto-scroll-off': 'pinned-bottom |  | true',
		'settings-changed/auto-scroll-on': 'following-bottom |  | true',
		'prepend-preservation-changed': 'following-bottom |  | true',
		'viewport-attached': 'following-bottom | disconnect-observer,create-observer | true',
		'viewport-detached': 'following-bottom | disconnect-observer | true',
		'content-attached': 'following-bottom |  | true',
		'content-detached': 'following-bottom |  | true',
		'spacer-mounted': 'following-bottom | start-timer,scroll-viewport | true',
		'message-registered': 'following-bottom | observe | true',
		'message-anchor-changed': 'following-bottom |  | true',
		'message-unregistered': 'following-bottom | unobserve | true',
		'content-changed': 'anchored-to-message | size-spacer,scroll-viewport | true',
		'resize-observed': 'following-bottom |  | true',
		scrolled: 'free-scrolling |  | true',
		'scroll-intent': 'free-scrolling |  | true',
		'scroll-to-message-requested': 'settling-jump | scroll-viewport | true',
		'scroll-to-edge-requested': 'following-bottom | start-timer,scroll-viewport | true',
		'visibility-requested': 'following-bottom | observe,observe,observe | true',
		'visibility-released': 'following-bottom | disconnect-observer | true',
		'observer-created': 'following-bottom | disconnect-observer | true',
		'observer-unavailable': 'following-bottom |  | true',
		'intersections-observed': 'following-bottom |  | true',
		'wait-ended/frame': 'following-bottom |  | true',
		'wait-ended/autoscrolling': 'following-bottom |  | true',
		destroyed: 'destroyed | cancel-timer,disconnect-observer | true',
	},
	'pinned-bottom': {
		'settings-changed': 'following-bottom | start-timer,scroll-viewport | true',
		'settings-changed/auto-scroll-off': 'pinned-bottom |  | true',
		'settings-changed/auto-scroll-on': 'following-bottom | start-timer,scroll-viewport | true',
		'prepend-preservation-changed': 'pinned-bottom |  | true',
		'viewport-attached': 'pinned-bottom | disconnect-observer,create-observer | true',
		'viewport-detached': 'pinned-bottom | disconnect-observer | true',
		'content-attached': 'free-scrolling |  | true',
		'content-detached': 'pinned-bottom |  | true',
		'spacer-mounted': 'pinned-bottom |  | true',
		'message-registered': 'pinned-bottom | observe | true',
		'message-anchor-changed': 'pinned-bottom |  | true',
		'message-unregistered': 'pinned-bottom | unobserve | true',
		'content-changed': 'anchored-to-message | size-spacer,scroll-viewport | true',
		'resize-observed': 'pinned-bottom |  | true',
		scrolled: 'free-scrolling |  | true',
		'scroll-intent': 'free-scrolling |  | true',
		'scroll-to-message-requested': 'settling-jump | scroll-viewport | true',
		'scroll-to-edge-requested': 'free-scrolling | start-timer,scroll-viewport | true',
		'visibility-requested': 'pinned-bottom | observe,observe,observe | true',
		'visibility-released': 'pinned-bottom | disconnect-observer | true',
		'observer-created': 'pinned-bottom | disconnect-observer | true',
		'observer-unavailable': 'pinned-bottom |  | true',
		'intersections-observed': 'pinned-bottom |  | true',
		'wait-ended/frame': 'pinned-bottom |  | true',
		'wait-ended/autoscrolling': 'pinned-bottom |  | true',
		destroyed: 'destroyed | cancel-timer,disconnect-observer | true',
	},
	'free-scrolling': {
		'settings-changed': 'free-scrolling |  | true',
		'settings-changed/auto-scroll-off': 'free-scrolling |  | true',
		'settings-changed/auto-scroll-on': 'free-scrolling |  | true',
		'prepend-preservation-changed': 'free-scrolling |  | true',
		'viewport-attached': 'free-scrolling | disconnect-observer,create-observer | true',
		'viewport-detached': 'free-scrolling | disconnect-observer | true',
		'content-attached': 'following-bottom |  | true',
		'content-detached': 'free-scrolling |  | true',
		'spacer-mounted': 'free-scrolling |  | true',
		'message-registered': 'free-scrolling | observe | true',
		'message-anchor-changed': 'free-scrolling |  | true',
		'message-unregistered': 'free-scrolling | unobserve | true',
		'content-changed': 'anchored-to-message | size-spacer,scroll-viewport | true',
		'resize-observed': 'free-scrolling |  | true',
		scrolled: 'free-scrolling |  | true',
		'scroll-intent': 'free-scrolling |  | true',
		'scroll-to-message-requested': 'settling-jump | scroll-viewport | true',
		'scroll-to-edge-requested': 'following-bottom | start-timer,scroll-viewport | true',
		'visibility-requested': 'free-scrolling | observe,observe,observe | true',
		'visibility-released': 'free-scrolling | disconnect-observer | true',
		'observer-created': 'free-scrolling | disconnect-observer | true',
		'observer-unavailable': 'free-scrolling |  | true',
		'intersections-observed': 'free-scrolling |  | true',
		'wait-ended/frame': 'free-scrolling |  | true',
		'wait-ended/autoscrolling': 'free-scrolling |  | true',
		destroyed: 'destroyed | cancel-timer,disconnect-observer | true',
	},
	'free-over-released-room': {
		'settings-changed': 'free-over-released-room |  | true',
		'settings-changed/auto-scroll-off': 'free-over-released-room |  | true',
		'settings-changed/auto-scroll-on': 'free-over-released-room |  | true',
		'prepend-preservation-changed': 'free-over-released-room |  | true',
		'viewport-attached': 'free-over-released-room | disconnect-observer,create-observer | true',
		'viewport-detached': 'free-over-released-room | disconnect-observer | true',
		'content-attached': 'following-bottom |  | true',
		'content-detached': 'free-over-released-room |  | true',
		'spacer-mounted': 'free-over-released-room | size-spacer | true',
		'message-registered': 'free-over-released-room | observe | true',
		'message-anchor-changed': 'free-over-released-room |  | true',
		'message-unregistered': 'free-over-released-room | unobserve | true',
		'content-changed': 'anchored-to-message | size-spacer,scroll-viewport | true',
		'resize-observed': 'free-over-released-room |  | true',
		scrolled: 'free-over-released-room |  | true',
		'scroll-intent': 'free-over-released-room |  | true',
		'scroll-to-message-requested': 'settling-jump | size-spacer,scroll-viewport | true',
		'scroll-to-edge-requested': 'following-bottom | size-spacer,start-timer,scroll-viewport | true',
		'visibility-requested': 'free-over-released-room | observe,observe,observe | true',
		'visibility-released': 'free-over-released-room | disconnect-observer | true',
		'observer-created': 'free-over-released-room | disconnect-observer | true',
		'observer-unavailable': 'free-over-released-room |  | true',
		'intersections-observed': 'free-over-released-room |  | true',
		'wait-ended/frame': 'free-over-released-room |  | true',
		'wait-ended/autoscrolling': 'free-over-released-room |  | true',
		destroyed: 'destroyed | cancel-timer,disconnect-observer | true',
	},
	'anchored-to-message': {
		'settings-changed': 'anchored-to-message |  | true',
		'settings-changed/auto-scroll-off': 'anchored-to-message |  | true',
		'settings-changed/auto-scroll-on': 'anchored-to-message |  | true',
		'prepend-preservation-changed': 'anchored-to-message |  | true',
		'viewport-attached': 'anchored-to-message | disconnect-observer,create-observer | true',
		'viewport-detached': 'anchored-to-message | disconnect-observer | true',
		'content-attached': 'following-bottom |  | true',
		'content-detached': 'anchored-to-message |  | true',
		'spacer-mounted': 'anchored-to-message | size-spacer | true',
		'message-registered': 'anchored-to-message | observe | true',
		'message-anchor-changed': 'anchored-to-message |  | true',
		'message-unregistered': 'anchored-to-message | unobserve | true',
		'content-changed': 'anchored-to-message | size-spacer,scroll-viewport | true',
		'resize-observed': 'anchored-to-message |  | true',
		scrolled: 'anchored-to-message |  | true',
		'scroll-intent': 'free-over-released-room |  | true',
		'scroll-to-message-requested': 'settling-jump | size-spacer,scroll-viewport | true',
		'scroll-to-edge-requested': 'following-bottom | size-spacer,start-timer,scroll-viewport | true',
		'visibility-requested': 'anchored-to-message | observe,observe,observe | true',
		'visibility-released': 'anchored-to-message | disconnect-observer | true',
		'observer-created': 'anchored-to-message | disconnect-observer | true',
		'observer-unavailable': 'anchored-to-message |  | true',
		'intersections-observed': 'anchored-to-message |  | true',
		'wait-ended/frame': 'anchored-to-message |  | true',
		'wait-ended/autoscrolling': 'anchored-to-message |  | true',
		destroyed: 'destroyed | cancel-timer,disconnect-observer | true',
	},
	'settling-jump': {
		'settings-changed': 'settling-jump |  | true',
		'settings-changed/auto-scroll-off': 'settling-jump |  | true',
		'settings-changed/auto-scroll-on': 'settling-jump |  | true',
		'prepend-preservation-changed': 'settling-jump |  | true',
		'viewport-attached': 'settling-jump | disconnect-observer,create-observer | true',
		'viewport-detached': 'settling-jump | disconnect-observer | true',
		'content-attached': 'following-bottom |  | true',
		'content-detached': 'settling-jump |  | true',
		'spacer-mounted': 'settling-jump |  | true',
		'message-registered': 'settling-jump | observe | true',
		'message-anchor-changed': 'settling-jump |  | true',
		'message-unregistered': 'settling-jump | unobserve | true',
		'content-changed': 'anchored-to-message | size-spacer,scroll-viewport | true',
		'resize-observed': 'settling-jump |  | true',
		scrolled: 'settling-jump |  | true',
		'scroll-intent': 'free-scrolling |  | true',
		'scroll-to-message-requested': 'settling-jump | scroll-viewport | true',
		'scroll-to-edge-requested': 'following-bottom | start-timer,scroll-viewport | true',
		'visibility-requested': 'settling-jump | observe,observe,observe | true',
		'visibility-released': 'settling-jump | disconnect-observer | true',
		'observer-created': 'settling-jump | disconnect-observer | true',
		'observer-unavailable': 'settling-jump |  | true',
		'intersections-observed': 'settling-jump |  | true',
		'wait-ended/frame': 'settling-jump |  | true',
		'wait-ended/autoscrolling': 'settling-jump |  | true',
		destroyed: 'destroyed | cancel-timer,disconnect-observer | true',
	},
	destroyed: {
		'settings-changed': 'destroyed |  | false',
		'settings-changed/auto-scroll-off': 'destroyed |  | false',
		'settings-changed/auto-scroll-on': 'destroyed |  | false',
		'prepend-preservation-changed': 'destroyed |  | false',
		'viewport-attached': 'destroyed |  | false',
		'viewport-detached': 'destroyed |  | false',
		'content-attached': 'destroyed |  | false',
		'content-detached': 'destroyed |  | false',
		'spacer-mounted': 'destroyed |  | false',
		'message-registered': 'destroyed |  | false',
		'message-anchor-changed': 'destroyed |  | false',
		'message-unregistered': 'destroyed |  | false',
		'content-changed': 'destroyed |  | false',
		'resize-observed': 'destroyed |  | false',
		scrolled: 'destroyed |  | false',
		'scroll-intent': 'destroyed |  | false',
		'scroll-to-message-requested': 'destroyed |  | false',
		'scroll-to-edge-requested': 'destroyed |  | false',
		'visibility-requested': 'destroyed |  | false',
		'visibility-released': 'destroyed |  | false',
		'observer-created': 'destroyed | disconnect-observer | false',
		'observer-unavailable': 'destroyed |  | false',
		'intersections-observed': 'destroyed |  | false',
		'wait-ended/frame': 'destroyed |  | false',
		'wait-ended/autoscrolling': 'destroyed |  | false',
		destroyed: 'destroyed |  | false',
	},
};

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const start = modelSource.search(new RegExp(`export type ${union}\\b`));
	if (start === -1) throw new Error(`${union} is not declared in brn-message-scroller-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('message scroller transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		const declarations = {
			modes: [] as string[],
			states: [] as string[],
			events: [] as string[],
			waits: [] as string[],
		};

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('message-scroller-next/src/lib/model/brn-message-scroller-model.ts');
			declarations.modes = declared(source, 'BrnMessageScrollerMode', 'kind');
			declarations.states = declared(source, 'BrnMessageScrollerState', 'kind');
			declarations.events = declared(source, 'BrnMessageScrollerEvent', 'type');
			declarations.waits = declared(source, 'BrnMessageScrollerWait', 'kind');
			expect(declarations.modes).toEqual([
				'anchored-to-message',
				'following-bottom',
				'free-over-released-room',
				'free-scrolling',
				'pinned-bottom',
				'settling-jump',
			]);
			expect(declarations.states).toEqual(['destroyed']);
			expect(declarations.waits).toEqual(['autoscrolling', 'frame']);
		});

		it('has a row for every state kind with a representative state of that kind', () => {
			expect(Object.keys(table).sort()).toEqual([...declarations.modes, ...declarations.states].sort());
			expect(Object.entries(starts).map(([row, state]) => [row, state.kind])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type and every wait kind, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(declarations.events);
			for (const wait of declarations.waits) expect(Object.keys(columns)).toContain(`wait-ended/${wait}`);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

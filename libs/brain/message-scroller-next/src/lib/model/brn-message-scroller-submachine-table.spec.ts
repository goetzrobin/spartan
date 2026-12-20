import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, it, test } from 'vitest';
import { brnMessageScrollerWithMode } from './brn-message-scroller-draft';
import {
	observerColumns,
	observerRows,
	requesterRows,
	subOutcome,
	waitColumns,
	waitRows,
} from './brn-message-scroller-submachine-fixture.test';
import { context, live } from './brn-message-scroller-table-fixture.test';
import { brnMessageScrollerUpdate } from './brn-message-scroller-update';

const observerTable: Record<keyof typeof observerRows, Record<keyof typeof observerColumns, string>> = {
	off: {
		'visibility-requested': 'creating | frame pending | autoscrolling off | create-observer',
		'visibility-released': 'off | frame pending | autoscrolling off | ',
		'observer-created': 'off | frame pending | autoscrolling off | disconnect-observer',
		'observer-unavailable': 'off | frame pending | autoscrolling off | ',
		'intersections-observed': 'off | frame pending | autoscrolling off | ',
		'viewport-attached': 'off | frame pending | autoscrolling off | ',
		'viewport-detached': 'off | frame pending | autoscrolling off | ',
	},
	none: {
		'visibility-requested': 'creating | frame pending | autoscrolling off | create-observer',
		'visibility-released': 'off | frame pending | autoscrolling off | ',
		'observer-created': 'none | frame pending | autoscrolling off | disconnect-observer',
		'observer-unavailable': 'none | frame pending | autoscrolling off | ',
		'intersections-observed': 'none | frame pending | autoscrolling off | ',
		'viewport-attached': 'creating | frame pending | autoscrolling off | create-observer',
		'viewport-detached': 'none | frame pending | autoscrolling off | ',
	},
	creating: {
		'visibility-requested': 'creating | frame pending | autoscrolling off | ',
		'visibility-released': 'off | frame pending | autoscrolling off | ',
		'observer-created': 'live | frame pending | autoscrolling off | observe,observe,observe',
		'observer-unavailable': 'layout | frame pending | autoscrolling off | ',
		'intersections-observed': 'creating | frame pending | autoscrolling off | ',
		'viewport-attached': 'creating | frame pending | autoscrolling off | create-observer',
		'viewport-detached': 'none | frame pending | autoscrolling off | ',
	},
	live: {
		'visibility-requested': 'live | frame pending | autoscrolling off | observe,observe,observe',
		'visibility-released': 'off | frame pending | autoscrolling off | disconnect-observer',
		'observer-created': 'live | frame pending | autoscrolling off | disconnect-observer',
		'observer-unavailable': 'live | frame pending | autoscrolling off | ',
		'intersections-observed': 'live | frame pending | autoscrolling off | ',
		'viewport-attached': 'creating | frame pending | autoscrolling off | disconnect-observer,create-observer',
		'viewport-detached': 'none | frame pending | autoscrolling off | disconnect-observer',
	},
	layout: {
		'visibility-requested': 'layout | frame pending | autoscrolling off | ',
		'visibility-released': 'off | frame pending | autoscrolling off | ',
		'observer-created': 'layout | frame pending | autoscrolling off | disconnect-observer',
		'observer-unavailable': 'layout | frame pending | autoscrolling off | ',
		'intersections-observed': 'layout | frame pending | autoscrolling off | ',
		'viewport-attached': 'layout | frame pending | autoscrolling off | ',
		'viewport-detached': 'layout | frame pending | autoscrolling off | ',
	},
};

const requesterTable: Record<keyof typeof requesterRows, Record<keyof typeof observerColumns, string>> = {
	'live/two-requesters': {
		'visibility-requested': 'live | frame pending | autoscrolling off | observe,observe,observe',
		'visibility-released': 'live | frame pending | autoscrolling off | ',
		'observer-created': 'live | frame pending | autoscrolling off | disconnect-observer',
		'observer-unavailable': 'live | frame pending | autoscrolling off | ',
		'intersections-observed': 'live | frame pending | autoscrolling off | ',
		'viewport-attached': 'creating | frame pending | autoscrolling off | disconnect-observer,create-observer',
		'viewport-detached': 'none | frame pending | autoscrolling off | disconnect-observer',
	},
};

const waitTable: Record<keyof typeof waitRows, Record<keyof typeof waitColumns, string>> = {
	'frame-idle': {
		'frame/current': 'live | frame idle | autoscrolling off | ',
		'frame/stale': 'live | frame idle | autoscrolling off | ',
		'autoscrolling/current': 'live | frame idle | autoscrolling off | ',
		'autoscrolling/stale': 'live | frame idle | autoscrolling off | ',
	},
	'frame-pending': {
		'frame/current': 'live | frame idle | autoscrolling off | ',
		'frame/stale': 'live | frame pending | autoscrolling off | ',
		'autoscrolling/current': 'live | frame pending | autoscrolling off | ',
		'autoscrolling/stale': 'live | frame pending | autoscrolling off | ',
	},
	'autoscrolling-on': {
		'frame/current': 'live | frame idle | autoscrolling on | ',
		'frame/stale': 'live | frame idle | autoscrolling on | ',
		'autoscrolling/current': 'live | frame idle | autoscrolling off | ',
		'autoscrolling/stale': 'live | frame idle | autoscrolling on | ',
	},
};

describe('message scroller sub-machine tables', () => {
	for (const row of Object.keys(requesterTable) as (keyof typeof requesterRows)[]) {
		for (const column of Object.keys(requesterTable[row]) as (keyof typeof observerColumns)[]) {
			test(`requesters ${row} / ${column}`, () => {
				expect(subOutcome(requesterRows[row], observerColumns[column])).toBe(requesterTable[row][column]);
			});
		}
	}
	for (const row of Object.keys(observerTable) as (keyof typeof observerRows)[]) {
		for (const column of Object.keys(observerTable[row]) as (keyof typeof observerColumns)[]) {
			test(`observer ${row} / ${column}`, () => {
				expect(subOutcome(observerRows[row], observerColumns[column])).toBe(observerTable[row][column]);
			});
		}
	}
	for (const row of Object.keys(waitTable) as (keyof typeof waitRows)[]) {
		for (const column of Object.keys(waitTable[row]) as (keyof typeof waitColumns)[]) {
			test(`wait ${row} / ${column}`, () => {
				expect(subOutcome(waitRows[row], waitColumns[column])).toBe(waitTable[row][column]);
			});
		}
	}

	it('drops the room of an anchored turn when it leaves the anchored kind', () => {
		const anchored = live(
			{ kind: 'anchored-to-message', turn: 'b', room: 'tail-spacer', after: 'follow' },
			{ spacerHeight: brnPx(40) },
		);
		const left = brnMessageScrollerWithMode(
			{ state: anchored, commands: [], view: null, context },
			{ kind: 'free-scrolling' },
		);

		expect(Object.keys(left.state)).not.toContain('room');
		expect(Object.keys(left.state)).not.toContain('turn');
		expect(Object.keys(left.state)).not.toContain('after');
	});

	it('stops observing only when the last requester releases visibility [ng-msc-1]', () => {
		const released = brnMessageScrollerUpdate(
			requesterRows['live/two-requesters'],
			observerColumns['visibility-released'],
			context,
		);
		const visibility = released.state.kind === 'destroyed' ? null : released.state.visibility;

		expect(visibility?.kind === 'tracking' ? visibility.requesters : null).toBe(1);
		expect(released.commands).toEqual([]);
		expect(subOutcome(released.state, observerColumns['visibility-released'])).toBe(
			'off | frame pending | autoscrolling off | disconnect-observer',
		);
	});

	it('counts a second request without a second observer [ng-msc-1]', () => {
		const requested = brnMessageScrollerUpdate(observerRows.live, observerColumns['visibility-requested'], context);
		const visibility = requested.state.kind === 'destroyed' ? null : requested.state.visibility;

		expect(visibility?.kind === 'tracking' ? visibility.requesters : null).toBe(2);
		expect(requested.commands.map((command) => command.type)).not.toContain('create-observer');
	});
});

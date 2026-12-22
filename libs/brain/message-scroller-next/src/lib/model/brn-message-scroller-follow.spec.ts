import { describe, expect, it, test } from 'vitest';
import {
	type BrnMessageScrollerFollowObservation,
	type BrnMessageScrollerFollowOutcome,
	brnMessageScrollerFollowOutcome,
	brnMessageScrollerObserveFollow,
} from './brn-message-scroller-follow';
import type { BrnMessageScrollerMode } from './brn-message-scroller-model';

type Kind = BrnMessageScrollerMode<never>['kind'];

const follow: Record<Kind, Record<BrnMessageScrollerFollowObservation, BrnMessageScrollerFollowOutcome>> = {
	'following-bottom': {
		'reached-end-with-auto-scroll': 'stay',
		'reached-released-room': 'stay',
		'reached-end': 'stay',
		'scrolled-away': 'release',
		none: 'stay',
	},
	'pinned-bottom': {
		'reached-end-with-auto-scroll': 'stay',
		'reached-released-room': 'stay',
		'reached-end': 'stay',
		'scrolled-away': 'release',
		none: 'stay',
	},
	'free-scrolling': {
		'reached-end-with-auto-scroll': 'follow',
		'reached-released-room': 'stay',
		'reached-end': 'stay',
		'scrolled-away': 'stay',
		none: 'stay',
	},
	'anchored-to-message': {
		'reached-end-with-auto-scroll': 'stay',
		'reached-released-room': 'stay',
		'reached-end': 'stay',
		'scrolled-away': 'stay',
		none: 'stay',
	},
	'settling-jump': {
		'reached-end-with-auto-scroll': 'stay',
		'reached-released-room': 'stay',
		'reached-end': 'stay',
		'scrolled-away': 'stay',
		none: 'stay',
	},
};

describe('message scroller follow transitions', () => {
	for (const kind of Object.keys(follow) as Kind[]) {
		for (const observation of Object.keys(follow[kind]) as BrnMessageScrollerFollowObservation[]) {
			test(`${kind} / ${observation}`, () => {
				expect(brnMessageScrollerFollowOutcome(kind, observation)).toBe(follow[kind][observation]);
			});
		}
	}

	it('names what a commit saw: the end with or without autoScroll, a scroll away, or nothing', () => {
		const at = (end: boolean) => ({ start: true, end });
		const facts = { scrolledUp: false, autoScroll: false, drainsRoom: false, autoscrolling: false };
		expect(brnMessageScrollerObserveFollow({ ...facts, edges: at(false), autoScroll: true })).toBe(
			'reached-end-with-auto-scroll',
		);
		expect(brnMessageScrollerObserveFollow({ ...facts, edges: at(false) })).toBe('reached-end');
		expect(brnMessageScrollerObserveFollow({ ...facts, edges: at(false), drainsRoom: true })).toBe('reached-end');
		expect(brnMessageScrollerObserveFollow({ ...facts, edges: at(false), autoScroll: true, drainsRoom: true })).toBe(
			'reached-released-room',
		);
		expect(brnMessageScrollerObserveFollow({ ...facts, edges: at(true), scrolledUp: true })).toBe('scrolled-away');
		expect(brnMessageScrollerObserveFollow({ ...facts, edges: at(true), scrolledUp: true, autoscrolling: true })).toBe(
			'none',
		);
		expect(brnMessageScrollerObserveFollow({ ...facts, edges: at(true) })).toBe('none');
	});
});

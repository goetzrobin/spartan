import { brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it, test } from 'vitest';
import type {
	BrnMessageScrollerEvent,
	BrnMessageScrollerLive,
	BrnMessageScrollerSettings,
} from './brn-message-scroller-model';
import { context, item, live, measurement } from './brn-message-scroller-table-fixture.test';
import { brnMessageScrollerUpdate } from './brn-message-scroller-update';

type Live = BrnMessageScrollerLive<string, string>;

const ROOM = 100;
const CONTENT_BOTTOM = 300;
const POSITIONS = { above: 100, inside: 130, 'at the end': 200 } as const;

const idle = { kind: 'idle' } as const;
const scrolling = { kind: 'autoscrolling', timer: 1, delay: context.autoscrollingClearDelay } as const;
const resize = {
	kind: 'pending',
	wait: { kind: 'frame', timer: 1 },
	due: { paint: false, resize: true, target: false, commit: false, visibility: false },
} as const;

function over(changes: Partial<Live> = {}): Live {
	return live(
		{ kind: 'free-over-released-room' },
		{ spacerHeight: brnPx(ROOM), visibility: { kind: 'off' }, frame: idle, ...changes },
	);
}

const settings: BrnMessageScrollerSettings = over().settings;

function at(scrollTop: number) {
	return measurement(scrollTop, [item('a', -scrollTop, CONTENT_BOTTOM, true)], {
		spacerHeight: brnPx(ROOM),
		scrollHeight: brnPx(CONTENT_BOTTOM + ROOM),
	});
}

const cases: Record<
	string,
	{ start: Live; event: (scrollTop: number) => BrnMessageScrollerEvent<string, string>; outcomes: readonly string[] }
> = {
	scrolled: {
		start: over(),
		event: (top) => ({ type: 'scrolled', measurement: at(top) }),
		outcomes: ['free-over-released-room 100', 'free-over-released-room 70', 'following-bottom 0'],
	},
	'a frame with a resize due': {
		start: over({ frame: resize }),
		event: (top) => ({ type: 'wait-ended', wait: resize.wait, measurement: at(top) }),
		outcomes: ['free-over-released-room 100', 'free-over-released-room 70', 'following-bottom 0'],
	},
	'scrolled during an automatic scroll': {
		start: over({ autoscrolling: { kind: 'on', wait: scrolling } }),
		event: (top) => ({ type: 'scrolled', measurement: at(top) }),
		outcomes: ['free-over-released-room 100', 'free-over-released-room 100', 'free-over-released-room 100'],
	},
	'an automatic scroll that ends, which leaves the reader in place as shadcn does': {
		start: over({ autoscrolling: { kind: 'on', wait: scrolling } }),
		event: (top) => ({ type: 'wait-ended', wait: scrolling, measurement: at(top) }),
		outcomes: ['free-over-released-room 100', 'free-over-released-room 100', 'free-over-released-room 100'],
	},
	'scrolled without autoScroll': {
		start: over({ settings: { ...settings, autoScroll: false } }),
		event: (top) => ({ type: 'scrolled', measurement: at(top) }),
		outcomes: ['free-over-released-room 100', 'free-over-released-room 100', 'free-over-released-room 100'],
	},
	'autoScroll switched on': {
		start: over({ settings: { ...settings, autoScroll: false } }),
		event: (top) => ({ type: 'settings-changed', settings, measurement: at(top) }),
		outcomes: ['free-over-released-room 100', 'free-over-released-room 70', 'following-bottom 0'],
	},
	'releasedRoom switched to keep': {
		start: over(),
		event: (top) => ({
			type: 'settings-changed',
			settings: { ...settings, releasedRoom: 'keep' },
			measurement: at(top),
		}),
		outcomes: ['free-scrolling 100', 'free-scrolling 100', 'free-scrolling 100'],
	},
};

describe('message scroller over a released room', () => {
	for (const [name, { start, event, outcomes }] of Object.entries(cases)) {
		Object.entries(POSITIONS).forEach(([position, top], index) => {
			test(`${name}, the reader ${position}`, () => {
				const { state } = brnMessageScrollerUpdate(start, event(top), context);
				expect(state.kind === 'destroyed' ? state.kind : `${state.kind} ${state.spacerHeight}`).toBe(outcomes[index]);
			});
		});
	}

	it('takes up a room that was kept when releasedRoom is switched to drain', () => {
		const kept = live({ kind: 'free-scrolling' }, { spacerHeight: brnPx(ROOM), frame: idle });
		const drains = brnMessageScrollerUpdate(
			kept,
			{ type: 'settings-changed', settings, measurement: at(130) },
			context,
		);
		expect(drains.state.kind).toBe('free-over-released-room');
		const used = brnMessageScrollerUpdate(drains.state, { type: 'scrolled', measurement: at(200) }, context);
		expect(used.state.kind).toBe('following-bottom');
	});

	it('enters the state only when the reader leaves a turn that still has room, and the room drains', () => {
		const leave = (changes: Partial<Live>) =>
			brnMessageScrollerUpdate(
				live({ kind: 'anchored-to-message', turn: 'a', room: 'tail-spacer', after: 'follow' }, changes),
				{ type: 'scroll-intent' },
				context,
			).state.kind;
		expect(leave({ spacerHeight: brnPx(40) })).toBe('free-over-released-room');
		expect(leave({ spacerHeight: brnPx(0) })).toBe('free-scrolling');
		expect(leave({ spacerHeight: brnPx(40), settings: { ...settings, releasedRoom: 'keep' } })).toBe('free-scrolling');
	});
});

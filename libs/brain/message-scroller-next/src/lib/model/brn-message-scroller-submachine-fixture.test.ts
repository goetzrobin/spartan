import { brnMs, brnPx } from '@spartan-ng/brain/core';
import type { BrnMessageScrollerObserver } from './brn-message-scroller-model';
import { context, live, resting, type TestEvent, type TestState } from './brn-message-scroller-table-fixture.test';
import { brnMessageScrollerUpdate } from './brn-message-scroller-update';

function tracking(observer: BrnMessageScrollerObserver<string>, requesters = 1): TestState {
	return live(
		{ kind: 'free-scrolling' },
		{
			visibility: {
				kind: 'tracking',
				requesters,
				observer,
				intersecting: [],
				published: { currentAnchorId: null, visibleMessageIds: [] },
			},
		},
	);
}

export const observerRows = {
	off: live({ kind: 'free-scrolling' }, { visibility: { kind: 'off' } }),
	none: tracking({ kind: 'none' }),
	creating: tracking({ kind: 'creating', inset: brnPx(64) }),
	live: tracking({ kind: 'live', watch: 'w', inset: brnPx(64) }),
	layout: tracking({ kind: 'layout' }),
} satisfies Record<string, TestState>;

export const requesterRows = {
	'live/two-requesters': tracking({ kind: 'live', watch: 'w', inset: brnPx(64) }, 2),
} satisfies Record<string, TestState>;

export const observerColumns = {
	'visibility-requested': { type: 'visibility-requested' },
	'visibility-released': { type: 'visibility-released' },
	'observer-created': { type: 'observer-created', watch: 'w2', inset: brnPx(64) },
	'observer-unavailable': { type: 'observer-unavailable' },
	'intersections-observed': { type: 'intersections-observed', entries: [{ part: 'b', intersecting: true }] },
	'viewport-attached': { type: 'viewport-attached', viewport: 'v2' },
	'viewport-detached': { type: 'viewport-detached', viewport: 'v' },
} satisfies Record<string, TestEvent>;

const idle = { kind: 'idle' } as const;

export const waitRows = {
	'frame-idle': live({ kind: 'free-scrolling' }, { frame: idle }),
	'frame-pending': live({ kind: 'free-scrolling' }),
	'autoscrolling-on': live(
		{ kind: 'free-scrolling' },
		{ frame: idle, autoscrolling: { kind: 'on', wait: { kind: 'autoscrolling', timer: 1, delay: brnMs(180) } } },
	),
} satisfies Record<string, TestState>;

export const waitColumns = {
	'frame/current': { type: 'wait-ended', wait: { kind: 'frame', timer: 1 }, measurement: resting },
	'frame/stale': { type: 'wait-ended', wait: { kind: 'frame', timer: 9 }, measurement: resting },
	'autoscrolling/current': {
		type: 'wait-ended',
		wait: { kind: 'autoscrolling', timer: 1, delay: brnMs(180) },
		measurement: resting,
	},
	'autoscrolling/stale': {
		type: 'wait-ended',
		wait: { kind: 'autoscrolling', timer: 9, delay: brnMs(180) },
		measurement: resting,
	},
} satisfies Record<string, TestEvent>;

export function subOutcome(state: TestState, event: TestEvent): string {
	const step = brnMessageScrollerUpdate(state, event, context);
	const next = step.state;
	if (next.kind === 'destroyed') return 'destroyed';
	const observer = next.visibility.kind === 'off' ? 'off' : next.visibility.observer.kind;
	const commands = step.commands.map((command) => command.type).join(',');
	return `${observer} | frame ${next.frame.kind} | autoscrolling ${next.autoscrolling.kind} | ${commands}`;
}

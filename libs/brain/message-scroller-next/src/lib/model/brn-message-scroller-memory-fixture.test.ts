import { brnPx } from '@spartan-ng/brain/core';
import { BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS } from './brn-message-scroller-model';
import {
	context,
	item,
	live,
	measurement,
	resting,
	type TestEvent,
	type TestState,
} from './brn-message-scroller-table-fixture.test';
import { brnMessageScrollerUpdate } from './brn-message-scroller-update';

const free = { kind: 'free-scrolling' } as const;
const idle = { kind: 'idle' } as const;

export const memoryRows = {
	'target/none': live(free, { frame: idle }),
	'target/queued': live(free, {
		frame: idle,
		pendingTarget: { kind: 'queued', messageId: 'x', target: { align: 'start', behavior: 'auto', scrollMargin: null } },
	}),
	'prepend/none': live(free, { frame: idle, prependAnchor: { kind: 'none' } }),
	'prepend/captured': live(free, {
		frame: idle,
		prependAnchor: { kind: 'captured', part: 'b', viewportTop: brnPx(0) },
	}),
	'opening/pending': live(free, { frame: idle, opening: { kind: 'pending', then: 'follow' } }),
	'opening/waiting': live(free, { frame: idle, opening: { kind: 'waiting', then: 'follow' } }),
	'opening/applied': live(free, { frame: idle, opening: { kind: 'applied', then: 'follow' } }),
} satisfies Record<string, TestState>;

const prepended = measurement(100, [item('p', -180, 80), item('a', -100, 100, true), item('b', 40, 300)], {
	scrollHeight: brnPx(480),
});

export const memoryColumns = {
	'message-registered': { type: 'message-registered', messageId: 'x', part: 'x', anchor: false },
	'content-changed/prepended': { type: 'content-changed', measurement: prepended },
	scrolled: { type: 'scrolled', measurement: resting },
	'spacer-mounted/empty': {
		type: 'spacer-mounted',
		content: 'c',
		spacer: 's2',
		measurement: measurement(0, [], { scrollHeight: brnPx(200) }),
	},
	'content-attached': { type: 'content-attached', content: 'c2' },
	'scroll-to-message-requested/missing': {
		type: 'scroll-to-message-requested',
		messageId: 'zz',
		target: { align: 'start', behavior: 'auto', scrollMargin: null },
		measurement: resting,
	},
	'settings-changed/position': {
		type: 'settings-changed',
		settings: { ...BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS, autoScroll: true, defaultScrollPosition: 'start' },
		measurement: resting,
	},
} satisfies Record<string, TestEvent>;

export function memoryOutcome(state: TestState, event: TestEvent): string {
	const step = brnMessageScrollerUpdate(state, event, context);
	const next = step.state;
	if (next.kind === 'destroyed') return 'destroyed';
	const commands = step.commands.map((command) => command.type).join(',');
	return `target ${next.pendingTarget.kind} | prepend ${next.prependAnchor.kind} | opening ${next.opening.kind} | ${commands}`;
}

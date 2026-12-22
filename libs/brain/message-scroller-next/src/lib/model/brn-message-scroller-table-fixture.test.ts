import { brnMs, brnPx } from '@spartan-ng/brain/core';
import {
	BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS,
	type BrnMessageScrollerContext,
	type BrnMessageScrollerEvent,
	type BrnMessageScrollerItemProbe,
	type BrnMessageScrollerLayout,
	type BrnMessageScrollerLive,
	type BrnMessageScrollerMode,
	type BrnMessageScrollerState,
	brnInitialMessageScrollerState,
} from './brn-message-scroller-model';
import { brnMessageScrollerUpdate } from './brn-message-scroller-update';

export type TestState = BrnMessageScrollerState<string, string>;
export type TestEvent = BrnMessageScrollerEvent<string, string>;

export const context: BrnMessageScrollerContext = { autoscrollingClearDelay: brnMs(180) };

export function item(part: string, top: number, height: number, anchor = false): BrnMessageScrollerItemProbe<string> {
	return { part, messageId: part, anchor, top: brnPx(top), height: brnPx(height) };
}

export function measurement(
	scrollTop: number,
	items: readonly BrnMessageScrollerItemProbe<string>[],
	overrides: Partial<BrnMessageScrollerLayout<string>> = {},
): BrnMessageScrollerLayout<string> {
	return {
		scrollTop: brnPx(scrollTop),
		clientHeight: brnPx(200),
		scrollHeight: brnPx(400),
		viewportHeight: brnPx(200),
		paddingStart: brnPx(0),
		paddingEnd: brnPx(0),
		spacerHeight: brnPx(0),
		items,
		nested: [],
		...overrides,
	};
}

export const resting = measurement(100, [item('a', -100, 100, true), item('b', 0, 300)]);

export function live(
	mode: BrnMessageScrollerMode<string>,
	changes: Partial<BrnMessageScrollerLive<string, string>> = {},
): BrnMessageScrollerLive<string, string> {
	const base = brnInitialMessageScrollerState<string, string>({
		...BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS,
		autoScroll: true,
	});
	return {
		...base,
		viewport: 'v',
		content: { content: 'c', spacer: 's' },
		messages: [
			{ messageId: 'a', part: 'a', anchor: true },
			{ messageId: 'b', part: 'b', anchor: false },
			{ messageId: 'n', part: 'n', anchor: true },
		],
		items: { count: 2, first: 'a' },
		handledAnchors: ['a'],
		opening: { kind: 'applied', then: 'follow' },
		painted: true,
		lastScrollTop: brnPx(100),
		scrollable: { start: true, end: true },
		frame: {
			kind: 'pending',
			wait: { kind: 'frame', timer: 1 },
			due: { paint: false, resize: false, target: false, commit: true, visibility: false },
		},
		timers: 1,
		visibility: {
			kind: 'tracking',
			requesters: 1,
			observer: { kind: 'live', watch: 'w', inset: brnPx(64) },
			intersecting: ['b'],
			published: { currentAnchorId: 'a', visibleMessageIds: ['b'] },
		},
		...changes,
		...mode,
	};
}

export const starts = {
	'following-bottom': live({ kind: 'following-bottom' }),
	'pinned-bottom': live(
		{ kind: 'pinned-bottom' },
		{
			settings: { ...BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS, autoScroll: false },
			opening: { kind: 'applied', then: 'rest' },
		},
	),
	'free-scrolling': live({ kind: 'free-scrolling' }),
	'free-over-released-room': live({ kind: 'free-over-released-room' }, { spacerHeight: brnPx(40) }),
	'anchored-to-message': live(
		{ kind: 'anchored-to-message', turn: 'b', room: 'tail-spacer', after: 'follow' },
		{ spacerHeight: brnPx(40) },
	),
	'settling-jump': live({ kind: 'settling-jump' }),
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, TestState>;

export type Row = keyof typeof starts;

const appended = measurement(100, [item('a', -100, 100, true), item('b', 0, 300), item('n', 300, 50, true)], {
	scrollHeight: brnPx(450),
});

export const columns = {
	'settings-changed': {
		type: 'settings-changed',
		settings: { ...BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS, autoScroll: true, scrollEdgeThreshold: brnPx(2) },
		measurement: resting,
	},
	'settings-changed/auto-scroll-off': {
		type: 'settings-changed',
		settings: { ...BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS, autoScroll: false },
		measurement: resting,
	},
	'settings-changed/auto-scroll-on': {
		type: 'settings-changed',
		settings: { ...BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS, autoScroll: true },
		measurement: resting,
	},
	'prepend-preservation-changed': { type: 'prepend-preservation-changed', preserve: false },
	'viewport-attached': { type: 'viewport-attached', viewport: 'v2' },
	'viewport-detached': { type: 'viewport-detached', viewport: 'v' },
	'content-attached': { type: 'content-attached', content: 'c2' },
	'content-detached': { type: 'content-detached', content: 'c' },
	'spacer-mounted': { type: 'spacer-mounted', content: 'c', spacer: 's2', measurement: resting },
	'message-registered': { type: 'message-registered', messageId: 'x', part: 'x', anchor: false },
	'message-anchor-changed': { type: 'message-anchor-changed', messageId: 'b', part: 'b', anchor: true },
	'message-unregistered': { type: 'message-unregistered', messageId: 'b', part: 'b' },
	'content-changed': { type: 'content-changed', measurement: appended },
	'resize-observed': { type: 'resize-observed' },
	scrolled: { type: 'scrolled', measurement: measurement(50, [item('a', -50, 100, true), item('b', 50, 300)]) },
	'scroll-intent': { type: 'scroll-intent' },
	'scroll-to-message-requested': {
		type: 'scroll-to-message-requested',
		messageId: 'b',
		target: { align: 'start', behavior: 'auto', scrollMargin: null },
		measurement: resting,
	},
	'scroll-to-edge-requested': {
		type: 'scroll-to-edge-requested',
		edge: 'end',
		behavior: 'smooth',
		measurement: resting,
	},
	'visibility-requested': { type: 'visibility-requested' },
	'visibility-released': { type: 'visibility-released' },
	'observer-created': { type: 'observer-created', watch: 'w2', inset: brnPx(64) },
	'observer-unavailable': { type: 'observer-unavailable' },
	'intersections-observed': { type: 'intersections-observed', entries: [{ part: 'a', intersecting: true }] },
	'wait-ended/frame': { type: 'wait-ended', wait: { kind: 'frame', timer: 1 }, measurement: resting },
	'wait-ended/autoscrolling': {
		type: 'wait-ended',
		wait: { kind: 'autoscrolling', timer: 1, delay: brnMs(180) },
		measurement: resting,
	},
	destroyed: { type: 'destroyed' },
} satisfies Record<string, TestEvent>;

export type ColumnName = keyof typeof columns;

export function outcomeOf(row: Row, column: ColumnName): string {
	const start: TestState = starts[row];
	const event: TestEvent = columns[column];
	const step = brnMessageScrollerUpdate(start, event, context);
	return `${step.state.kind} | ${step.commands.map((command) => command.type).join(',')} | ${step.accepted}`;
}

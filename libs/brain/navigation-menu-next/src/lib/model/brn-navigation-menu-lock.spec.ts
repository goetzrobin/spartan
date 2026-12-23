import { type BrnPopoverState, type BrnTriggerId, toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import {
	type BrnNavigationMenuLockEvent,
	type BrnNavigationMenuLockMenu,
	type BrnNavigationMenuLockState,
	type BrnNavigationMenuLockStep,
	brnNavigationMenuHoverOpened,
	brnNavigationMenuLockMenu,
	brnNavigationMenuLocksOnTrigger,
	initialBrnNavigationMenuLock,
	nextBrnNavigationMenuLock,
} from './brn-navigation-menu-lock';

type Target = 'list-a' | 'list-b';
type State = BrnNavigationMenuLockState<Target>;
type Event = BrnNavigationMenuLockEvent<Target>;
type Step = BrnNavigationMenuLockStep<Target>;

const a: BrnTriggerId = toBrnTriggerId('a');
const b: BrnTriggerId = toBrnTriggerId('b');
const free: State = { kind: 'free' };
const lockedA: State = { kind: 'locked', trigger: a, target: 'list-a' };
const lockedB: State = { kind: 'locked', trigger: b, target: 'list-b' };

const same = (state: State): Step => ({ state, commands: [], result: null });
const block = (target: Target) => ({ type: 'block-pointer' as const, target });
const restore = (target: Target) => ({ type: 'restore-pointer' as const, target });
const on = (trigger: BrnTriggerId, menu: BrnNavigationMenuLockMenu, owner: boolean): Event => ({
	type: 'pointer-on-trigger',
	trigger,
	target: trigger === a ? 'list-a' : 'list-b',
	menu,
	owner,
});

const table: readonly [string, State, Event, Step][] = [
	['free, pointer on a trigger of a closed menu stays free', free, on(a, 'closed', false), same(free)],
	[
		'free, pointer on the owner of a hover-open menu blocks the list',
		free,
		on(a, 'open', true),
		{ state: lockedA, commands: [block('list-a')], result: null },
	],
	[
		'free, pointer on another trigger of an open menu blocks the list',
		free,
		on(a, 'open', false),
		{ state: lockedA, commands: [block('list-a')], result: null },
	],
	[
		'free, pointer on the owner of a menu pinned by a press, a key or focus stays free',
		free,
		on(a, 'pinned', true),
		same(free),
	],
	[
		'free, pointer on another trigger of a menu pinned by a press, a key or focus blocks the list',
		free,
		on(a, 'pinned', false),
		{ state: lockedA, commands: [block('list-a')], result: null },
	],
	[
		'free, hover-opened blocks the list',
		free,
		{ type: 'hover-opened', trigger: a, target: 'list-a' },
		{ state: lockedA, commands: [block('list-a')], result: null },
	],
	['free, popup-entered changes nothing', free, { type: 'popup-entered' }, same(free)],
	['free, trigger-pressed changes nothing', free, { type: 'trigger-pressed' }, same(free)],
	['free, traversal-ended changes nothing', free, { type: 'traversal-ended' }, same(free)],
	['free, closed changes nothing', free, { type: 'closed' }, same(free)],
	['free, scope-taken changes nothing', free, { type: 'scope-taken' }, same(free)],
	['free, trigger-removed changes nothing', free, { type: 'trigger-removed', trigger: a }, same(free)],
	[
		'locked, pointer on a trigger of a closed menu restores the list',
		lockedA,
		on(a, 'closed', false),
		{ state: free, commands: [restore('list-a')], result: null },
	],
	['locked, pointer back on its trigger keeps the lock', lockedA, on(a, 'open', true), same(lockedA)],
	[
		'locked, pointer on another trigger moves the lock',
		lockedA,
		on(b, 'open', false),
		{ state: lockedB, commands: [restore('list-a'), block('list-b')], result: null },
	],
	[
		'locked, pointer on the owner of a menu pinned by a press, a key or focus restores the list',
		lockedA,
		on(a, 'pinned', true),
		{ state: free, commands: [restore('list-a')], result: null },
	],
	[
		'locked, pointer on another trigger of a menu pinned by a press, a key or focus moves the lock',
		lockedA,
		on(b, 'pinned', false),
		{ state: lockedB, commands: [restore('list-a'), block('list-b')], result: null },
	],
	[
		'locked, hover-opened by its trigger keeps the lock',
		lockedA,
		{ type: 'hover-opened', trigger: a, target: 'list-a' },
		same(lockedA),
	],
	[
		'locked, hover-opened by another trigger moves the lock',
		lockedA,
		{ type: 'hover-opened', trigger: b, target: 'list-b' },
		{ state: lockedB, commands: [restore('list-a'), block('list-b')], result: null },
	],
	[
		'locked, popup-entered restores the list',
		lockedA,
		{ type: 'popup-entered' },
		{ state: free, commands: [restore('list-a')], result: null },
	],
	[
		'locked, trigger-pressed restores the list',
		lockedA,
		{ type: 'trigger-pressed' },
		{ state: free, commands: [restore('list-a')], result: null },
	],
	[
		'locked, traversal-ended restores the list, the pointer left the safe polygon',
		lockedA,
		{ type: 'traversal-ended' },
		{ state: free, commands: [restore('list-a')], result: null },
	],
	[
		'locked, closed restores the list',
		lockedA,
		{ type: 'closed' },
		{ state: free, commands: [restore('list-a')], result: null },
	],
	[
		'locked, scope-taken frees the lock without touching the list, its new owner restored it',
		lockedA,
		{ type: 'scope-taken' },
		{ state: free, commands: [], result: null },
	],
	[
		'locked, trigger-removed of its trigger restores the list',
		lockedA,
		{ type: 'trigger-removed', trigger: a },
		{ state: free, commands: [restore('list-a')], result: null },
	],
	[
		'locked, trigger-removed of another trigger keeps the lock',
		lockedA,
		{ type: 'trigger-removed', trigger: b },
		same(lockedA),
	],
];

function popover(state: Partial<Extract<BrnPopoverState, { kind: 'open' }>>): BrnPopoverState {
	return {
		kind: 'open',
		owner: { kind: 'trigger', trigger: a, gesture: { kind: 'hover', via: 'hover', warm: false }, release: 'pending' },
		closeRequested: null,
		entering: { kind: 'none' },
		switchedFrom: null,
		pendingTrigger: null,
		modality: { focus: 'free', modal: false, scrollLock: 'none' },
		hoverFocus: 'none',
		mode: { kind: 'hovering', phase: 'impatient' },
		placedBy: 'engine',
		tabbingOut: 'no',
		closes: 0,
		...state,
	};
}

describe('nextBrnNavigationMenuLock', () => {
	it('starts free', () => {
		expect(initialBrnNavigationMenuLock()).toEqual({ kind: 'free' });
	});

	it.each(table)('%s', (_name, state, event, expected) => {
		expect(nextBrnNavigationMenuLock(state, event)).toEqual(expected);
	});

	it('has a row for every state and event', () => {
		const name = (event: Event) =>
			event.type === 'pointer-on-trigger' ? `${event.type}-${event.menu}-${event.owner}` : event.type;
		const pairs = new Set(table.map(([, state, event]) => `${state.kind}×${name(event)}`));
		const events = [
			'pointer-on-trigger-closed-false',
			'pointer-on-trigger-open-true',
			'pointer-on-trigger-open-false',
			'pointer-on-trigger-pinned-true',
			'pointer-on-trigger-pinned-false',
			'hover-opened',
			'popup-entered',
			'trigger-pressed',
			'traversal-ended',
			'closed',
			'scope-taken',
			'trigger-removed',
		];
		expect([...pairs].sort()).toEqual(['free', 'locked'].flatMap((kind) => events.map((e) => `${kind}×${e}`)).sort());
	});

	it('locks on a trigger unless the menu is closed or the pointer is on the trigger that pinned it', () => {
		expect(
			(['closed', 'open', 'pinned'] as const).flatMap((menu) =>
				[true, false].map((owner) => brnNavigationMenuLocksOnTrigger(menu, owner)),
			),
		).toEqual([false, false, true, true, false, true]);
	});

	it('reads the menu from the popover: closed, open by hover or program, or pinned by a press, a key or focus', () => {
		const closed: BrnPopoverState = {
			kind: 'closed',
			openRequested: null,
			lastClose: null,
			lastTrigger: null,
			kept: false,
			pendingOpen: null,
			pressed: null,
			closes: 0,
		};
		const pinned = (since: 'trigger-press' | 'program') =>
			popover({ mode: { kind: 'pinned', since, pendingOpen: null, exit: 'untracked', source: null } });
		expect([closed, popover({}), pinned('program'), pinned('trigger-press')].map(brnNavigationMenuLockMenu)).toEqual([
			'closed',
			'open',
			'open',
			'pinned',
		]);
		expect([closed, popover({}), pinned('trigger-press')].map(brnNavigationMenuHoverOpened)).toEqual([
			false,
			true,
			false,
		]);
	});
});

import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverFollowsHover } from './brn-popover-derived';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { brnModality } from './brn-popover-steps';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

interface World {
	readonly mounted: boolean;
	readonly shown: boolean;
	readonly inTree: boolean;
	readonly returnOwed: boolean;
	readonly positioning: boolean;
	readonly scrollLocked: boolean;
	readonly outsideInert: boolean;
	readonly backdrop: boolean;
	readonly hoverClose: boolean;
	readonly patientClick: boolean;
	readonly returnWatched: boolean;
}

interface Node {
	readonly state: BrnPopoverState;
	readonly world: World;
	readonly parent: Node | null;
	readonly via: BrnPopoverEvent | null;
}

type Invariant = (before: Node, event: BrnPopoverEvent, step: BrnPopoverStep, after: World) => string | null;

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');

const events: readonly BrnPopoverEvent[] = [
	{ type: 'trigger-press', trigger: T1, input: 'mouse', action: 'activate', release: 'consumed' },
	{ type: 'trigger-press', trigger: T2, input: 'keyboard', action: 'activate', release: 'consumed' },
	{ type: 'area-press', input: 'touch', releaseDelay: brnMs(500) },
	{ type: 'item-press' },
	{ type: 'press-released-outside' },
	{ type: 'outside-press', pressed: { kind: 'none' }, target: 'page', moment: 'focus-settled' },
	{ type: 'outside-press', pressed: { kind: 'none' }, target: 'page', moment: 'focus-to-come' },
	{
		type: 'outside-press',
		pressed: { kind: 'control', element: document.createElement('button') },
		target: 'page',
		moment: 'focus-settled',
	},
	{ type: 'escape-key' },
	{ type: 'close-press', reason: 'close-press' },
	{ type: 'focus-out' },
	{ type: 'focus-guard', guard: 'after-popup' },
	{ type: 'focus-guard', guard: 'before-trigger' },
	{ type: 'focus-beside-finished' },
	{ type: 'scroll' },
	{ type: 'window-resize' },
	{ type: 'trigger-focus' },
	{ type: 'trigger-removed', trigger: T1 },
	{ type: 'program-open', trigger: null },
	{ type: 'program-open', trigger: T2 },
	{ type: 'program-close' },
	{ type: 'open-input', open: true },
	{ type: 'open-input', open: false },
	{ type: 'open-input-initial', open: true, entry: 'still' },
	{ type: 'suspended-input', suspended: true, open: null },
	{ type: 'suspended-input', suspended: true, open: false },
	{ type: 'suspended-input', suspended: false, open: null },
	{ type: 'hold', close: 1 },
	{ type: 'enter-started' },
	{ type: 'enter-finished' },
	{ type: 'exit-finished' },
	{ type: 'close-parts-changed' },
	{ type: 'hover-enter', trigger: T1, delay: 300, via: 'hover', warm: false },
	{ type: 'hover-enter', trigger: T2, delay: 0, via: 'hover', warm: false },
	{ type: 'hover-move', trigger: T1, delay: 300 },
	{ type: 'hover-leave', closeDelay: brnMs(0), from: { kind: 'popup' }, via: 'hover' },
	{ type: 'hover-leave', closeDelay: brnMs(0), from: { kind: 'trigger', trigger: T1 }, via: 'hover' },
	{ type: 'owner-gone', trigger: T1 },
	{ type: 'popup-press' },
	{ type: 'timer-elapsed', timer: 'hover-open', trigger: T1 },
	{ type: 'timer-elapsed', timer: 'hover-open', trigger: T2 },
	{ type: 'timer-elapsed', timer: 'hover-close', trigger: null },
	{ type: 'timer-elapsed', timer: 'patient-click', trigger: null },
	{ type: 'program-unmount' },
	{ type: 'content-removed' },
	{ type: 'content-replaced' },
	{ type: 'created-open' },
	{ type: 'parts-settled', trigger: T1 },
	{ type: 'destroyed' },
];

const suspendedOpen: BrnPopoverEvent = { type: 'suspended-input', suspended: true, open: true };
const resumedOpen: BrnPopoverEvent = { type: 'suspended-input', suspended: false, open: true };

const crossingAndFocus: readonly BrnPopoverEvent[] = [
	{ type: 'hover-cross', closeDelay: brnMs(0), from: { kind: 'trigger', trigger: T1 }, exit: { x: 0, y: 0 } },
	{ type: 'hover-aim', zone: 'trough', side: 'right', sample: { kind: 'seen', x: -3, y: 0, at: 10 } },
	{ type: 'hover-nested', from: { kind: 'trigger', trigger: T1 } },
	{ type: 'popup-focus-lost', lastTabbable: null },
];

const besidesHover: ReadonlySet<BrnPopoverEvent['type']> = new Set([
	'area-press',
	'press-released-outside',
	'window-resize',
	'scroll',
	'suspended-input',
	'enter-started',
	'enter-finished',
	'content-removed',
	'content-replaced',
	'created-open',
	'parts-settled',
]);

const leaveWithNothingOpen: BrnPopoverEvent = {
	type: 'hover-leave',
	closeDelay: brnMs(0),
	from: { kind: 'popup' },
	via: 'hover',
};

const nestedOverlay: readonly BrnPopoverEvent[] = [
	...events.filter((event) => !besidesHover.has(event.type)),
	...crossingAndFocus,
	{ type: 'hover-nested', from: { kind: 'page' } },
	leaveWithNothingOpen,
	{ type: 'nested-closed', nested: 'inner', by: 'pointer' },
	{ type: 'nested-closed', nested: 'inner', by: 'other' },
	{ type: 'nested-closed', nested: 'elsewhere', by: 'pointer' },
	{
		type: 'trigger-unhighlighted',
		trigger: T1,
		timing: { kind: 'after-delay', closeDelay: brnMs(0) },
		cause: 'pointer-on-sibling',
	},
];

const closedWorld: World = {
	mounted: false,
	shown: false,
	inTree: false,
	returnOwed: false,
	positioning: false,
	scrollLocked: false,
	outsideInert: false,
	backdrop: false,
	hoverClose: false,
	patientClick: false,
	returnWatched: false,
};

function apply(world: World, step: BrnPopoverStep): { world: World; problems: string[] } {
	const problems: string[] = [];
	let next = world;
	for (const command of step.commands) {
		switch (command.type) {
			case 'mount-view': {
				if (next.mounted) problems.push('mounts a view that is already mounted');
				next = { ...next, mounted: true, shown: true };
				break;
			}
			case 'show-view':
			case 'remount-view': {
				if (!next.mounted) problems.push('shows a view that is not mounted');
				next = { ...next, shown: true };
				break;
			}
			case 'hide-view': {
				next = { ...next, shown: false };
				break;
			}
			case 'unmount-view': {
				if (!next.mounted) problems.push('unmounts a view that is not mounted');
				next = { ...next, mounted: false, shown: false };
				break;
			}
			case 'enter-tree': {
				if (next.inTree) problems.push('enters the overlay tree twice');
				if (next.returnOwed) problems.push('opens while it still owes the focus of its last close');
				next = { ...next, inTree: true };
				break;
			}
			case 'leave-tree': {
				if (!next.inTree) problems.push('leaves the overlay tree without being in it');
				next = { ...next, inTree: false };
				break;
			}
			case 'start-positioning': {
				next = { ...next, positioning: true };
				break;
			}
			case 'stop-positioning': {
				next = { ...next, positioning: false };
				break;
			}
			case 'lock-scroll': {
				if (next.scrollLocked) problems.push('locks scroll twice');
				next = { ...next, scrollLocked: true };
				break;
			}
			case 'start-timer': {
				if (command.timer === 'hover-close') next = { ...next, hoverClose: true };
				if (command.timer === 'patient-click') next = { ...next, patientClick: true };
				break;
			}
			case 'cancel-timer': {
				if (command.timer === 'hover-close') next = { ...next, hoverClose: false };
				if (command.timer === 'patient-click') next = { ...next, patientClick: false };
				break;
			}
			case 'track-hover-exit':
			case 'track-nested-exit':
			case 'track-nested-return':
			case 'stop-nested-return': {
				next = { ...next, returnWatched: command.type === 'track-nested-return' };
				break;
			}
			case 'show-backdrop': {
				if (next.backdrop) problems.push('shows the backdrop twice');
				next = { ...next, backdrop: true };
				break;
			}
			case 'hide-backdrop': {
				if (!next.backdrop) problems.push('hides a backdrop that is not shown');
				next = { ...next, backdrop: false };
				break;
			}
			case 'make-outside-inert':
			case 'restore-outside': {
				next = { ...next, outsideInert: command.type === 'make-outside-inert' };
				break;
			}
			case 'unlock-scroll': {
				if (!next.scrollLocked) problems.push('unlocks scroll that is not locked');
				next = { ...next, scrollLocked: false };
				break;
			}
			case 'focus': {
				const waits = command.target === 'trigger' || command.target === 'before-open';
				next = { ...next, returnOwed: waits && command.when === 'next-frame-if-lost' };
				break;
			}
			case 'focus-final-after-press': {
				next = { ...next, returnOwed: true };
				break;
			}
			case 'withdraw-owed-focus':
			case 'cancel-focus-frame': {
				next = { ...next, returnOwed: false };
				break;
			}
			case 'emit-change-complete': {
				break;
			}
		}
	}
	return { world: next, problems };
}

function pinned(state: BrnPopoverState): boolean {
	return state.kind === 'open' && state.mode.kind === 'pinned';
}

function waitsForNested(state: BrnPopoverState): boolean {
	return state.kind === 'open' && state.mode.kind === 'hovering' && state.mode.phase === 'away'
		? state.mode.until.kind === 'nested-closed'
		: false;
}

function mayReturn(state: BrnPopoverState): boolean {
	if (state.kind !== 'open' || state.mode.kind === 'pinned') return false;
	return waitsForNested(state) || (state.mode.phase === 'leaving' && state.mode.returnsTo === 'nested');
}

function modalityFollowsContext(state: BrnPopoverState, context: BrnPopoverContext): boolean {
	return (
		state.kind !== 'open' || JSON.stringify(state.modality) === JSON.stringify(brnModality(context, state.placedBy))
	);
}

function invariants(context: BrnPopoverContext): Invariant[] {
	return [
		(before, _event, step) =>
			before.state.kind === 'destroyed' &&
			(JSON.stringify(step.state) !== JSON.stringify(before.state) || step.commands.length > 0 || step.request !== null)
				? 'changes something after destroyed'
				: null,
		(_before, _event, step, after) =>
			step.state.kind === 'open' && !(after.mounted && after.shown) ? 'is open without a shown view' : null,
		(_before, _event, step, after) =>
			step.state.kind === 'open' && !after.inTree ? 'is open without being in the overlay tree' : null,
		(_before, _event, step, after) =>
			step.state.kind === 'open' && !after.positioning ? 'is open without positioning' : null,
		(_before, _event, step, after) =>
			(step.state.kind === 'closed' || step.state.kind === 'suspended') &&
			!context.keepMounted &&
			!step.state.kept &&
			after.mounted
				? 'is closed with a view left mounted'
				: null,
		(_before, _event, step, after) =>
			(step.state.kind === 'closed' || step.state.kind === 'suspended' || step.state.kind === 'destroyed') &&
			after.inTree
				? 'is closed but still in the overlay tree'
				: null,
		(_before, _event, step, after) =>
			after.scrollLocked !==
			(step.state.kind === 'open' && step.state.modality.scrollLock !== 'none' && pinned(step.state))
				? 'locks scroll, or leaves it unlocked, against the scroll lock of its modality'
				: null,
		(_before, _event, step, after) =>
			after.backdrop !== (context.modal === true && pinned(step.state))
				? 'shows the backdrop, or hides it, against the modal rule'
				: null,
		(_before, _event, step, after) =>
			after.hoverClose && !brnPopoverFollowsHover(step.state)
				? 'leaves a hover-close timer running after the hover open ended'
				: null,
		(_before, _event, step, after) =>
			after.patientClick && !brnPopoverFollowsHover(step.state)
				? 'leaves the patient-click timer running after the hover open ended'
				: null,
		(_before, _event, step, after) =>
			after.hoverClose && waitsForNested(step.state)
				? 'waits for the overlay inside while its own close timer runs'
				: null,
		(_before, _event, step, after) =>
			after.returnWatched !== mayReturn(step.state)
				? 'watches for the return of the pointer, or does not, against its phase'
				: null,
		(_before, event, step) =>
			event.type === 'nested-closed' && event.nested === 'inner' && waitsForNested(step.state)
				? 'waits though nothing inside is open any more'
				: null,
		(_before, _event, step, after) =>
			after.outsideInert !== (brnModality(context, 'engine').focus === 'trapped' && pinned(step.state))
				? 'leaves the page inert, or open without it, against the focus-trap rule'
				: null,
		(_before, _event, step) =>
			modalityFollowsContext(step.state, context)
				? null
				: 'holds a modality that the context and who places the popup did not decide',
		(before, _event, step) => {
			if (step.request === null || step.request.open !== (before.state.kind === 'open')) return null;
			const switching =
				before.state.kind === 'open' &&
				step.request.open &&
				step.request.trigger !== null &&
				step.request.trigger !== before.state.owner.trigger;
			return switching ? null : `asks to set open to ${String(step.request.open)} while it already is`;
		},
		(before, event, step) =>
			context.controlled &&
			before.state.kind !== 'open' &&
			step.state.kind === 'open' &&
			event.type !== 'open-input' &&
			event.type !== 'open-input-initial' &&
			event !== resumedOpen
				? `opens on its own while controlled, on ${event.type}`
				: null,
	];
}

function path(node: Node): string {
	const steps: string[] = [];
	for (let current: Node | null = node; current?.via; current = current.parent) {
		steps.unshift(JSON.stringify(current.via));
	}
	return steps.join(' → ');
}

function contextOf(context: BrnPopoverContext, event: BrnPopoverEvent): BrnPopoverContext {
	return event === leaveWithNothingOpen ? { ...context, nestedOpen: [] } : context;
}

function explore(
	context: BrnPopoverContext,
	sent: readonly BrnPopoverEvent[] = events,
	limit = 20_000,
): { states: number; violations: string[] } {
	const start: Node = { state: initialBrnPopoverState(false, context), world: closedWorld, parent: null, via: null };
	const key = (node: Node) => JSON.stringify([node.state, node.world]);
	const seen = new Set([key(start)]);
	const queue = [start];
	const checks = invariants(context);
	const violations: string[] = [];
	for (let index = 0; index < queue.length && seen.size < limit; index++) {
		const before = queue[index];
		if (before === undefined) break;
		for (const event of sent) {
			const step = nextBrnPopoverState(before.state, event, contextOf(context, event));
			const { world, problems } = apply(before.world, step);
			const after: Node = { state: step.state, world, parent: before, via: event };
			const broken = [...problems, ...checks.map((check) => check(before, event, step, world))].filter(
				(problem): problem is string => problem !== null,
			);
			for (const problem of broken) violations.push(`${problem}: ${path(after)}`);
			if (broken.length > 0) continue;
			const id = key(after);
			if (!seen.has(id)) {
				seen.add(id);
				queue.push(after);
			}
		}
	}
	return { states: seen.size, violations };
}

function sentTo(context: BrnPopoverContext): readonly BrnPopoverEvent[] {
	const resumed = context.controlled ? [suspendedOpen, resumedOpen] : [];
	return [...events, ...resumed, ...(context.pointerReversal === 'closes' ? crossingAndFocus : [])];
}

const setups = [false, true].flatMap((controlled) =>
	[false, true].flatMap((keepMounted) =>
		[false, true, 'trap-focus' as const].flatMap((modal) =>
			(['reposition', 'block', 'close'] as const).flatMap((scrollBehavior) =>
				(['immediate', 'cover-on-touch'] as const).map((modalScrollLock): BrnPopoverContext => ({
					...brnDefaultContext(controlled),
					modal,
					modalScrollLock,
					closePart: modal === true,
					keepMounted,
					scrollBehavior,
				})),
			),
		),
	),
);

const optional: readonly BrnPopoverContext[] = [false, true].map((controlled) => ({
	...brnDefaultContext(controlled),
	hoverOpenFocus: 'initial',
	pointerReversal: 'closes',
	focusRecovery: 'tabbable',
}));

describe('BrnPopover model, every event order', () => {
	it.each(
		[...setups, ...optional].map((context) => [JSON.stringify({ ...context, disabledTriggers: [] }), context] as const),
	)('keeps its invariants in every reachable state: %s', (_name, context) => {
		const { states, violations } = explore(context, sentTo(context));
		expect(states).toBeGreaterThan(5);
		expect(violations.slice(0, 5)).toEqual([]);
	});
});

const placementEvents: readonly BrnPopoverEvent[] = [
	...events,
	{ type: 'trigger-press', trigger: T1, input: 'touch', action: 'activate', release: 'consumed' },
	{ type: 'behavior-placement-changed', owned: false },
	{ type: 'behavior-placement-changed', owned: true },
	{ type: 'positioned' },
];

const placementSetups = (['always', 'unless-opened-by-touch'] as const).flatMap((behaviorOwnsPlacement) =>
	[false, true].flatMap((modal) =>
		(['reposition', 'block'] as const).flatMap((scrollBehavior) =>
			(['immediate', 'cover-on-touch'] as const).map((modalScrollLock): BrnPopoverContext => ({
				...brnDefaultContext(false),
				behaviorOwnsPlacement,
				modal,
				modalScrollLock,
				closePart: modal,
				scrollBehavior,
			})),
		),
	),
);

describe('BrnPopover model with a behavior that places the popup, every event order', () => {
	it.each(placementSetups.map((context) => [JSON.stringify({ ...context, disabledTriggers: [] }), context] as const))(
		'keeps its invariants, the scroll lock among them, whoever places the popup: %s',
		(_name, context) => {
			const { states, violations } = explore(context, placementEvents);
			expect(states).toBeGreaterThan(5);
			expect(violations.slice(0, 5)).toEqual([]);
		},
	);
});

const nestedSetups = [false, true].flatMap((controlled) =>
	(['owner-leave', 'any-leave'] as const).map((programPinReleasedBy): BrnPopoverContext => ({
		...brnDefaultContext(controlled),
		nestedOpen: ['inner'],
		programPinReleasedBy,
	})),
);

describe('BrnPopover model with an overlay open inside, every event order', () => {
	it.each(nestedSetups.map((context) => [JSON.stringify({ ...context, disabledTriggers: [] }), context] as const))(
		'keeps its invariants, waiting for the overlay inside among them: %s',
		(_name, context) => {
			const { states, violations } = explore(context, nestedOverlay);
			expect(states).toBeGreaterThan(5);
			expect(violations.slice(0, 5)).toEqual([]);
		},
	);
});

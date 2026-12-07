import { brnPopoverFollowsHover } from './brn-popover-derived';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { brnModality } from './brn-popover-steps';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

interface World {
	readonly mounted: boolean;
	readonly shown: boolean;
	readonly inTree: boolean;
	readonly positioning: boolean;
	readonly scrollLocked: boolean;
	readonly outsideInert: boolean;
	readonly backdrop: boolean;
	readonly hoverClose: boolean;
	readonly patientClick: boolean;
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
	{ type: 'trigger-press', trigger: T1, input: 'mouse' },
	{ type: 'trigger-press', trigger: T2, input: 'keyboard' },
	{ type: 'outside-press', onFocusable: false },
	{ type: 'outside-press', onFocusable: true },
	{ type: 'escape-key' },
	{ type: 'close-press' },
	{ type: 'focus-out' },
	{ type: 'focus-guard', guard: 'after-popup' },
	{ type: 'focus-guard', guard: 'before-trigger' },
	{ type: 'scroll' },
	{ type: 'trigger-removed', trigger: T1 },
	{ type: 'program-open', trigger: null },
	{ type: 'program-open', trigger: T2 },
	{ type: 'program-close' },
	{ type: 'open-input', open: true },
	{ type: 'open-input', open: false },
	{ type: 'enter-started' },
	{ type: 'enter-finished' },
	{ type: 'exit-finished' },
	{ type: 'close-parts-changed' },
	{ type: 'hover-enter', trigger: T1, delay: 300 },
	{ type: 'hover-enter', trigger: T2, delay: 0 },
	{ type: 'hover-move', trigger: T1, delay: 300 },
	{ type: 'hover-leave', closeDelay: 0 },
	{ type: 'hover-leave', closeDelay: 0, from: 'trigger' },
	{ type: 'owner-gone', trigger: T1 },
	{ type: 'popup-press' },
	{ type: 'timer-elapsed', timer: 'hover-open', trigger: T1 },
	{ type: 'timer-elapsed', timer: 'hover-open', trigger: T2 },
	{ type: 'timer-elapsed', timer: 'hover-close', trigger: null },
	{ type: 'timer-elapsed', timer: 'patient-click', trigger: null },
	{ type: 'unmount' },
	{ type: 'program-unmount' },
	{ type: 'content-removed' },
	{ type: 'destroyed' },
];

const closedWorld: World = {
	mounted: false,
	shown: false,
	inTree: false,
	positioning: false,
	scrollLocked: false,
	outsideInert: false,
	backdrop: false,
	hoverClose: false,
	patientClick: false,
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
			case 'show-view': {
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
			case 'make-outside-inert': {
				next = { ...next, outsideInert: true };
				break;
			}
			case 'restore-outside': {
				next = { ...next, outsideInert: false };
				break;
			}
			case 'unlock-scroll': {
				if (!next.scrollLocked) problems.push('unlocks scroll that is not locked');
				next = { ...next, scrollLocked: false };
				break;
			}
			case 'focus':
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

function modalityFollowsContext(state: BrnPopoverState, context: BrnPopoverContext): boolean {
	return state.kind !== 'open' || JSON.stringify(state.modality) === JSON.stringify(brnModality(context));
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
			step.state.kind === 'closed' && !context.keepMounted && !step.state.kept && after.mounted
				? 'is closed with a view left mounted'
				: null,
		(_before, _event, step, after) =>
			(step.state.kind === 'closed' || step.state.kind === 'destroyed') && after.inTree
				? 'is closed but still in the overlay tree'
				: null,
		(_before, _event, step, after) =>
			after.scrollLocked !== (context.modal === true && pinned(step.state))
				? 'locks scroll, or leaves it unlocked, against the modal rule'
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
			after.outsideInert !== (brnModality(context).focus === 'trapped' && pinned(step.state))
				? 'leaves the page inert, or open without it, against the focus-trap rule'
				: null,
		(_before, _event, step) =>
			modalityFollowsContext(step.state, context) ? null : 'holds a modality that the context did not decide',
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
			context.controlled && before.state.kind !== 'open' && step.state.kind === 'open' && event.type !== 'open-input'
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

function holdsFor(state: BrnPopoverState): BrnPopoverEvent[] {
	switch (state.kind) {
		case 'open': {
			const change = state.closeRequested?.changes[0];
			return change === undefined ? [] : [{ type: 'hold', change }];
		}
		case 'closing': {
			const change = state.changes[0];
			return change === undefined ? [] : [{ type: 'hold', change }];
		}
		case 'closed':
		case 'destroyed': {
			return [];
		}
	}
}

function explore(context: BrnPopoverContext, limit = 20_000): { states: number; violations: string[] } {
	const start: Node = { state: initialBrnPopoverState(false, context), world: closedWorld, parent: null, via: null };
	const key = (node: Node) =>
		JSON.stringify([node.state, node.world], (name, value: unknown) =>
			name === 'changes' && Array.isArray(value) ? value.length > 0 : value,
		);
	const seen = new Set([key(start)]);
	const queue = [start];
	const checks = invariants(context);
	const violations: string[] = [];
	for (let index = 0; index < queue.length && seen.size < limit; index++) {
		const before = queue[index];
		if (before === undefined) break;
		for (const event of [...events, ...holdsFor(before.state)]) {
			const step = nextBrnPopoverState(before.state, event, context);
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

const setups = [false, true].flatMap((controlled) =>
	[false, true].flatMap((keepMounted) =>
		[false, true, 'trap-focus' as const].map((modal): BrnPopoverContext => ({
			controlled,
			triggerId: null,
			modal,
			closePart: modal === true,
			keepMounted,
			scrollBehavior: 'reposition',
			disabledTriggers: new Set(),
			finalFocus: 'trigger',
			closeOnEscape: true,
			closeOnOutsidePress: true,
			triggerRenamed: 'follow',
		})),
	),
);

describe('BrnPopover model, every event order', () => {
	it.each(setups.map((context) => [JSON.stringify({ ...context, disabledTriggers: [] }), context] as const))(
		'keeps its invariants in every reachable state: %s',
		(_name, context) => {
			const { states, violations } = explore(context);
			expect(states).toBeGreaterThan(5);
			expect(violations.slice(0, 5)).toEqual([]);
		},
	);
});

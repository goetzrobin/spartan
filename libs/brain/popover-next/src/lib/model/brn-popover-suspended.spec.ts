import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnPopoverChange,
	type BrnPopoverContext,
	type BrnPopoverEvent,
	type BrnPopoverState,
	type BrnPopoverStep,
	toBrnTriggerId,
} from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const free = brnDefaultContext(false);
const controlled = brnDefaultContext(true);
const keeping: BrnPopoverContext = { ...free, keepMounted: true };

const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse', action: 'activate' };
const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300, via: 'hover', warm: false };
const hoverOpen: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const openInput = (open: boolean): BrnPopoverEvent => ({ type: 'open-input', open });
const DISABLED = { reason: 'disabled', by: { kind: 'request', press: null } };
const suspendOpen: BrnPopoverEvent = { type: 'suspended-input', suspended: true, open: true };
const suspend: BrnPopoverEvent = { type: 'suspended-input', suspended: true, open: null };
const resume: BrnPopoverEvent = { type: 'suspended-input', suspended: false, open: null };
const resumeOpen: BrnPopoverEvent = { type: 'suspended-input', suspended: false, open: true };
const resumeClosed: BrnPopoverEvent = { type: 'suspended-input', suspended: false, open: false };
const exit: BrnPopoverEvent = { type: 'exit-finished' };

function after(context: BrnPopoverContext, ...events: BrnPopoverEvent[]): BrnPopoverState {
	return events.reduce(
		(state, event) => nextBrnPopoverState(state, event, context).state,
		initialBrnPopoverState(false, context),
	);
}

function step(context: BrnPopoverContext, ...events: BrnPopoverEvent[]): BrnPopoverStep {
	const last = events[events.length - 1] ?? suspend;
	return nextBrnPopoverState(after(context, ...events.slice(0, -1)), last, context);
}

const swipes: BrnPopoverContext = { ...free, triggerPress: new Map([[T1, 'toggles']]) };

function reported(from: BrnPopoverStep): BrnPopoverChange | null {
	const report = from.commands.find((command) => command.type === 'report-after-render');
	return report === undefined ? null : report.change;
}

const opens: readonly [string, BrnPopoverEvent][] = [
	['trigger-press', press],
	['area-press', { type: 'area-press', input: 'mouse', releaseDelay: brnMs(500) }],
	['swipe-open', { type: 'swipe-open', trigger: T1, input: 'touch' }],
	['program-open', { type: 'program-open', trigger: T1 }],
	['owner-open', { type: 'owner-open', reason: 'input-change' }],
	['open-input', openInput(true)],
	['hover-enter', { type: 'hover-enter', trigger: T1, delay: 0, via: 'hover', warm: false }],
];

describe('a popover that gets suspended', () => {
	it('closes an open popover for the reason disabled, and ends suspended after its exit', () => {
		const closing = step(free, press, suspend);
		expect(closing.request).toBeNull();
		expect(closing.commands).toContainEqual({
			type: 'report-after-render',
			change: { open: false, reason: 'disabled', trigger: T1 },
			close: 1,
		});
		expect(closing.state).toMatchObject({ kind: 'closing', reason: 'disabled', end: 'suspended' });
		expect(after(free, press, suspend, exit)).toEqual({
			kind: 'suspended',
			lastClose: DISABLED,
			lastTrigger: T1,
			kept: false,
			closes: 1,
		});
	});

	it('closes at once when its open input is controlled, without waiting for the parent', () => {
		const closing = step(controlled, openInput(true), suspend);
		expect(reported(closing)).toEqual({ open: false, reason: 'disabled', trigger: null });
		expect(closing.state).toMatchObject({ kind: 'closing', end: 'suspended' });
	});

	it('reports nothing to a parent that closed it in the same render', () => {
		const closing = step(controlled, openInput(true), { type: 'suspended-input', suspended: true, open: false });
		expect(closing.state).toMatchObject({ kind: 'closing', end: 'suspended' });
		expect(reported(closing)).toBeNull();
	});

	it('keeps the popup of a keepMounted popover mounted and hidden', () => {
		expect(after(keeping, press, suspend, exit)).toEqual({
			kind: 'suspended',
			lastClose: DISABLED,
			lastTrigger: T1,
			kept: true,
			closes: 1,
		});
		expect(step(keeping, press, suspend, exit).commands).toContainEqual({ type: 'hide-view' });
	});

	it('forgets a hover open that is still waiting for its delay', () => {
		const suspended = step(free, enter, suspend);
		expect(suspended.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(step(free, enter, suspend, hoverOpen)).toMatchObject({ state: { kind: 'suspended' }, commands: [] });
	});

	it('forgets a hover open that waits while the popup closes', () => {
		const suspended = step(free, press, { type: 'escape-key' }, enter, suspend);
		expect(suspended.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(suspended.state).toMatchObject({ kind: 'closing', pendingOpen: null, end: 'suspended' });
	});

	it('forgets an open the parent has not answered', () => {
		expect(after(controlled, press, suspend, resume)).toMatchObject({ kind: 'closed', openRequested: null });
		const reopening = [openInput(true), openInput(false), press, suspend] as const;
		expect(after(controlled, ...reopening)).toMatchObject({ kind: 'closing', openRequested: null, end: 'suspended' });
	});

	it('forgets a popover created open that has not shown yet', () => {
		const settled: BrnPopoverEvent = { type: 'parts-settled', trigger: T1 };
		expect(after(free, { type: 'created-open' }, suspend, settled).kind).toBe('suspended');
		expect(after(free, suspend, { type: 'created-open' }, settled).kind).toBe('suspended');
	});
});

describe('a suspended popover', () => {
	it.each(opens)('refuses %s without a command or a request, and opens on it once resumed', (_name, event) => {
		const suspended = after(swipes, suspend);
		expect(nextBrnPopoverState(suspended, event, swipes)).toEqual({ state: suspended, commands: [], request: null });
		expect(after(swipes, suspend, resume, event).kind).toBe('open');
	});

	it.each(opens)('refuses %s while its popup still closes, and opens on it once resumed', (_name, event) => {
		const closing = after(swipes, enter, hoverOpen, press, { type: 'escape-key' }, suspend);
		expect(nextBrnPopoverState(closing, event, swipes)).toEqual({ state: closing, commands: [], request: null });
		expect(after(swipes, press, { type: 'escape-key' }, suspend, resume, event).kind).toBe('open');
	});

	it('refuses an asked open of a controlled popover, so its parent hears nothing', () => {
		expect(step(controlled, suspend, press).request).toBeNull();
	});

	it('stays closed when it is resumed, also when its popup still closes or its parent keeps it closed', () => {
		expect(after(free, press, suspend, exit, resume)).toMatchObject({ kind: 'closed', lastTrigger: T1, closes: 1 });
		expect(after(free, press, suspend, resume, exit)).toMatchObject({ kind: 'closed', lastTrigger: T1, closes: 1 });
		expect(after(controlled, openInput(true), suspend, exit, resumeClosed).kind).toBe('closed');
	});

	it('opens when it is resumed while its open input is true, asking its parent nothing', () => {
		const opened = step(controlled, openInput(true), suspend, exit, resumeOpen);
		expect(opened.state).toMatchObject({ kind: 'open', entering: { kind: 'own' } });
		expect(opened.request).toBeNull();
		const reopened = step(controlled, openInput(true), suspend, resumeOpen);
		expect(reopened.state.kind).toBe('open');
		expect(reopened.request).toBeNull();
	});

	it('follows a rename of its last trigger', () => {
		const renamed: BrnPopoverEvent = { type: 'trigger-renamed', from: T1, to: T2 };
		expect(after(free, press, suspend, exit, renamed)).toMatchObject({ kind: 'suspended', lastTrigger: T2 });
	});

	it('unmounts a kept popup when it is no longer kept, its content goes or it is destroyed', () => {
		const kept = [press, suspend, exit] as const;
		const unmounts = [{ type: 'unmount-view' }];
		expect(nextBrnPopoverState(after(keeping, ...kept), { type: 'keep-mounted-input', keep: false }, free)).toEqual({
			state: { kind: 'suspended', lastClose: DISABLED, lastTrigger: T1, kept: false, closes: 1 },
			commands: unmounts,
			request: null,
		});
		expect(step(keeping, ...kept, { type: 'content-removed' }).commands).toEqual(unmounts);
		expect(step(keeping, ...kept, { type: 'content-replaced' }).commands).toEqual(unmounts);
		expect(step(keeping, ...kept, { type: 'destroyed' }).commands).toEqual(unmounts);
	});
});

type SuspensionRow =
	| 'mounted suspended'
	| 'mounted suspended, controlled'
	| 'closed'
	| 'closed, asked to open'
	| 'opening'
	| 'open'
	| 'open, controlled'
	| 'closing'
	| 'closing, then suspended'
	| 'suspended'
	| 'suspended, controlled with open still true';
type SuspensionColumn =
	| 'suspend'
	| 'resume'
	| 'resume/open input true'
	| 'resume/open input false'
	| 'open-input/true'
	| 'open-input/false'
	| 'created-open'
	| 'exit-finished';

const escape: BrnPopoverEvent = { type: 'escape-key' };
const painted: BrnPopoverEvent = { type: 'enter-started' };
const suspensionStarts: { readonly [Key in SuspensionRow]: readonly [BrnPopoverContext, readonly BrnPopoverEvent[]] } =
	{
		'mounted suspended': [free, [suspend]],
		'mounted suspended, controlled': [controlled, [suspend]],
		closed: [free, []],
		'closed, asked to open': [controlled, [press]],
		opening: [free, [press]],
		open: [free, [press, painted, { type: 'enter-finished' }]],
		'open, controlled': [controlled, [openInput(true), painted, { type: 'enter-finished' }]],
		closing: [free, [press, escape]],
		'closing, then suspended': [free, [press, escape, suspend]],
		suspended: [free, [press, suspend, exit]],
		'suspended, controlled with open still true': [controlled, [openInput(true), suspend, exit]],
	};

const suspensionColumns: { readonly [Key in SuspensionColumn]: BrnPopoverEvent } = {
	suspend,
	resume,
	'resume/open input true': resumeOpen,
	'resume/open input false': resumeClosed,
	'open-input/true': openInput(true),
	'open-input/false': openInput(false),
	'created-open': { type: 'created-open' },
	'exit-finished': exit,
};

function shownAs(state: BrnPopoverState): string {
	switch (state.kind) {
		case 'open': {
			return state.entering.kind === 'none' ? 'open' : 'opening';
		}
		case 'closed': {
			return state.openRequested === null ? 'closed' : 'closed, asked to open';
		}
		case 'closing': {
			return `closing, then ${state.end}`;
		}
		case 'suspended':
		case 'destroyed': {
			return state.kind;
		}
	}
}

function suspensionOutcome(row: SuspensionRow, column: SuspensionColumn): readonly [string, string] {
	const [context, events] = suspensionStarts[row];
	const taken = step(context, ...events, suspensionColumns[column]);
	const change = reported(taken);
	return [shownAs(taken.state), change === null ? 'silent' : `reports open=${change.open} for ${change.reason}`];
}

const suspensionTable: {
	readonly [Key in SuspensionRow]: { readonly [Key in SuspensionColumn]: readonly [string, string] };
} = {
	'mounted suspended': {
		suspend: ['suspended', 'silent'],
		resume: ['closed', 'silent'],
		'resume/open input true': ['opening', 'silent'],
		'resume/open input false': ['closed', 'silent'],
		'open-input/true': ['suspended', 'silent'],
		'open-input/false': ['suspended', 'silent'],
		'created-open': ['suspended', 'silent'],
		'exit-finished': ['suspended', 'silent'],
	},
	'mounted suspended, controlled': {
		suspend: ['suspended', 'silent'],
		resume: ['closed', 'silent'],
		'resume/open input true': ['opening', 'silent'],
		'resume/open input false': ['closed', 'silent'],
		'open-input/true': ['suspended', 'silent'],
		'open-input/false': ['suspended', 'silent'],
		'created-open': ['suspended', 'silent'],
		'exit-finished': ['suspended', 'silent'],
	},
	closed: {
		suspend: ['suspended', 'silent'],
		resume: ['closed', 'silent'],
		'resume/open input true': ['closed', 'silent'],
		'resume/open input false': ['closed', 'silent'],
		'open-input/true': ['opening', 'silent'],
		'open-input/false': ['closed', 'silent'],
		'created-open': ['closed, asked to open', 'silent'],
		'exit-finished': ['closed', 'silent'],
	},
	'closed, asked to open': {
		suspend: ['suspended', 'silent'],
		resume: ['closed, asked to open', 'silent'],
		'resume/open input true': ['closed, asked to open', 'silent'],
		'resume/open input false': ['closed, asked to open', 'silent'],
		'open-input/true': ['opening', 'silent'],
		'open-input/false': ['closed', 'silent'],
		'created-open': ['closed, asked to open', 'silent'],
		'exit-finished': ['closed, asked to open', 'silent'],
	},
	opening: {
		suspend: ['closing, then suspended', 'reports open=false for disabled'],
		resume: ['opening', 'silent'],
		'resume/open input true': ['opening', 'silent'],
		'resume/open input false': ['opening', 'silent'],
		'open-input/true': ['opening', 'silent'],
		'open-input/false': ['closing, then closed', 'silent'],
		'created-open': ['opening', 'silent'],
		'exit-finished': ['opening', 'silent'],
	},
	open: {
		suspend: ['closing, then suspended', 'reports open=false for disabled'],
		resume: ['open', 'silent'],
		'resume/open input true': ['open', 'silent'],
		'resume/open input false': ['open', 'silent'],
		'open-input/true': ['open', 'silent'],
		'open-input/false': ['closing, then closed', 'silent'],
		'created-open': ['open', 'silent'],
		'exit-finished': ['open', 'silent'],
	},
	'open, controlled': {
		suspend: ['closing, then suspended', 'reports open=false for disabled'],
		resume: ['open', 'silent'],
		'resume/open input true': ['open', 'silent'],
		'resume/open input false': ['open', 'silent'],
		'open-input/true': ['open', 'silent'],
		'open-input/false': ['closing, then closed', 'silent'],
		'created-open': ['open', 'silent'],
		'exit-finished': ['open', 'silent'],
	},
	closing: {
		suspend: ['closing, then suspended', 'silent'],
		resume: ['closing, then closed', 'silent'],
		'resume/open input true': ['closing, then closed', 'silent'],
		'resume/open input false': ['closing, then closed', 'silent'],
		'open-input/true': ['open', 'silent'],
		'open-input/false': ['closing, then closed', 'silent'],
		'created-open': ['closing, then closed', 'silent'],
		'exit-finished': ['closed', 'silent'],
	},
	'closing, then suspended': {
		suspend: ['closing, then suspended', 'silent'],
		resume: ['closing, then closed', 'silent'],
		'resume/open input true': ['open', 'silent'],
		'resume/open input false': ['closing, then closed', 'silent'],
		'open-input/true': ['closing, then suspended', 'silent'],
		'open-input/false': ['closing, then suspended', 'silent'],
		'created-open': ['closing, then suspended', 'silent'],
		'exit-finished': ['suspended', 'silent'],
	},
	suspended: {
		suspend: ['suspended', 'silent'],
		resume: ['closed', 'silent'],
		'resume/open input true': ['opening', 'silent'],
		'resume/open input false': ['closed', 'silent'],
		'open-input/true': ['suspended', 'silent'],
		'open-input/false': ['suspended', 'silent'],
		'created-open': ['suspended', 'silent'],
		'exit-finished': ['suspended', 'silent'],
	},
	'suspended, controlled with open still true': {
		suspend: ['suspended', 'silent'],
		resume: ['closed', 'silent'],
		'resume/open input true': ['opening', 'silent'],
		'resume/open input false': ['closed', 'silent'],
		'open-input/true': ['suspended', 'silent'],
		'open-input/false': ['suspended', 'silent'],
		'created-open': ['suspended', 'silent'],
		'exit-finished': ['suspended', 'silent'],
	},
};

describe('the suspension of a popover, from every stage of its life', () => {
	describe.each(Object.keys(suspensionTable) as SuspensionRow[])('from %s', (row) => {
		it.each(Object.keys(suspensionColumns) as SuspensionColumn[])('%s gives the listed state and request', (column) => {
			expect(suspensionOutcome(row, column)).toEqual(suspensionTable[row][column]);
		});
	});
});

describe('who owns a popover that opens again when its suspension ends', () => {
	const hovered = [enter, hoverOpen, openInput(true)];

	it.each([
		['after its exit', [suspendOpen, exit, resumeOpen]],
		['during its exit', [suspendOpen, resumeOpen]],
		['after a second suspension in the same exit', [suspendOpen, resume, suspendOpen, exit, resumeOpen]],
	] as const)('is the trigger that was hovered, %s', (name, events) => {
		const state = after(controlled, ...hovered, ...events);
		expect(state).toMatchObject(
			name === 'after a second suspension in the same exit'
				? { kind: 'open', owner: { kind: 'program' }, mode: { kind: 'pinned' } }
				: { kind: 'open', owner: { kind: 'trigger', trigger: T1 }, mode: { kind: 'hovering', phase: 'held' } },
		);
	});

	it('does not take the focus or lock the page of a hovered popover', () => {
		const modal: BrnPopoverContext = { ...controlled, modal: true };
		const types = step(modal, ...hovered, suspendOpen, exit, resumeOpen).commands.map((command) => command.type);
		expect(types).toContain('mount-view');
		expect(types).not.toContain('focus');
		expect(types).not.toContain('lock-scroll');
	});

	it('is the program when a press had opened it', () => {
		const state = after(controlled, press, openInput(true), suspendOpen, exit, resumeOpen);
		expect(state).toMatchObject({ kind: 'open', owner: { kind: 'program' }, mode: { kind: 'pinned' } });
	});

	it.each([
		['while it was suspended', [suspendOpen, exit, openInput(false), resumeOpen]],
		['during its exit', [suspendOpen, openInput(false), exit, resumeOpen]],
		['when the suspension ended', [suspendOpen, exit, resumeClosed, openInput(true)]],
		['when the suspension ended during its exit', [suspendOpen, resumeClosed, openInput(true)]],
	] as const)('is the program once the parent took the close %s', (_when, events) => {
		const state = after(controlled, ...hovered, ...events);
		expect(state).toMatchObject({ kind: 'open', owner: { kind: 'program' }, mode: { kind: 'pinned' } });
	});
});

describe('the hovered trigger a suspended popover remembers', () => {
	const T3 = toBrnTriggerId('t3');
	const from = { kind: 'trigger', trigger: T1 } as const;
	const left: BrnPopoverEvent = { type: 'hover-leave', closeDelay: brnMs(0), from, via: 'hover' };
	const PROGRAM = { kind: 'open', owner: { kind: 'program' }, mode: { kind: 'pinned' } };
	const hoveredOn = (trigger: typeof T1) => ({
		kind: 'open',
		owner: { kind: 'trigger', trigger },
		mode: { kind: 'hovering', phase: 'held' },
	});
	const events: readonly [string, BrnPopoverEvent, object][] = [
		['its trigger is renamed', { type: 'trigger-renamed', from: T1, to: T3 }, hoveredOn(T3)],
		['another trigger is renamed', { type: 'trigger-renamed', from: T2, to: T3 }, hoveredOn(T1)],
		['its trigger is removed', { type: 'trigger-removed', trigger: T1 }, PROGRAM],
		['another trigger is removed', { type: 'trigger-removed', trigger: T2 }, hoveredOn(T1)],
		['its trigger is disabled', { type: 'trigger-disabled', trigger: T1 }, PROGRAM],
		['its trigger shows another row', { type: 'trigger-recycled', trigger: T1, kept: false }, PROGRAM],
		[
			'its trigger shows another row, its own still there',
			{ type: 'trigger-recycled', trigger: T1, kept: true },
			hoveredOn(T1),
		],
		['the pointer leaves', left, PROGRAM],
		[
			'the pointer leaves toward the closing popup',
			{ type: 'hover-cross', closeDelay: brnMs(0), from, exit: { x: 0, y: 0 } },
			PROGRAM,
		],
		[
			'focus leaves',
			{ type: 'hover-leave', closeDelay: brnMs(0), from, via: 'focus', to: { kind: 'elsewhere' } },
			hoveredOn(T1),
		],
		['its trigger id is set', { type: 'trigger-id-input', target: { kind: 'mounted', trigger: T2 } }, PROGRAM],
		['its open input is still true', openInput(true), hoveredOn(T1)],
		['its open input turns false', openInput(false), PROGRAM],
	];

	describe.each([
		['after its exit', [suspendOpen, exit]],
		['during its exit', [suspendOpen]],
	] as const)('%s', (_when, suspended) => {
		it.each(events)('when %s', (_name, event, reopened) => {
			const state = after(controlled, enter, hoverOpen, openInput(true), ...suspended, event, resumeOpen);
			expect(state).toMatchObject(reopened);
		});
	});
});

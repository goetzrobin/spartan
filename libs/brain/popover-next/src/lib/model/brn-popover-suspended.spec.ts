import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverInstant } from './brn-popover-derived';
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
const suspendClosed: BrnPopoverEvent = { type: 'suspended-input', suspended: true, open: false };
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
	const mounted: BrnPopoverContext = {
		...controlled,
		triggerPress: new Map([
			[T1, 'toggles'],
			[T2, 'toggles'],
		]),
	};
	const hovered = [enter, hoverOpen, openInput(true)];
	const left: BrnPopoverEvent = {
		type: 'hover-leave',
		closeDelay: brnMs(0),
		from: { kind: 'trigger', trigger: T1 },
		via: 'hover',
	};
	const programAt = (trigger: typeof T1 | null) => ({
		kind: 'open',
		owner: { kind: 'program', trigger },
		mode: { kind: 'pinned', since: 'program' },
	});

	describe.each([
		['a hover', hovered],
		['a hover whose pointer had left', [...hovered, left]],
		['a hover that a press made sticky', [...hovered, press]],
		['a press', [press, openInput(true)]],
	] as const)('opened by %s', (_name, opened) => {
		it('is the parent, as for any open by its input, after the exit', () => {
			expect(after(mounted, ...opened, suspendOpen, exit, resumeOpen)).toMatchObject(programAt(null));
		});

		it('is the parent during the exit, and the popup stays at its trigger', () => {
			const resumed = step(mounted, ...opened, suspendOpen, resumeOpen);
			expect(resumed.state).toMatchObject(programAt(T1));
			expect(resumed.commands.map((command) => command.type)).not.toContain('start-positioning');
		});
	});

	it.each([
		['its trigger is removed', { type: 'trigger-removed', trigger: T1 }],
		['its trigger is disabled', { type: 'trigger-disabled', trigger: T1 }],
		['the pointer leaves', left],
		['the pointer comes back', enter],
	] as const)('is the parent also when %s while it is suspended', (_name, event) => {
		expect(after(mounted, ...hovered, suspendOpen, exit, event, resumeOpen)).toMatchObject(programAt(null));
	});

	it.each([
		['after the exit', [exit]],
		['during the exit', []],
	] as const)('is the trigger that its trigger id names, %s', (_when, during) => {
		const named: BrnPopoverContext = { ...mounted, triggerId: T2 };
		expect(after(named, ...hovered, suspendOpen, ...during, resumeOpen)).toMatchObject(programAt(T2));
	});

	it('is the parent, without a trigger, when no trigger had opened it', () => {
		expect(after(mounted, openInput(true), suspendOpen, resumeOpen)).toMatchObject(programAt(null));
		expect(after(mounted, openInput(true), suspendOpen, exit, resumeOpen)).toMatchObject(programAt(null));
	});

	it('stays at a trigger that was made again under its id', () => {
		const made: BrnPopoverEvent = { type: 'trigger-removed', trigger: T1 };
		expect(after(mounted, press, openInput(true), made, suspendOpen, resumeOpen)).toMatchObject(programAt(T1));
	});

	it.each([
		['with the end of a suspension', [suspendOpen], resumeOpen],
		['by its open input', [openInput(false)], openInput(true)],
	] as const)(
		'is the parent, without a trigger, when its trigger went away during the exit and it opens again %s',
		(_how, closed, opened) => {
			const gone: BrnPopoverContext = { ...mounted, triggerPress: new Map([[T2, 'toggles']]) };
			const closing = after(mounted, press, openInput(true), ...closed);
			expect(nextBrnPopoverState(closing, opened, mounted).state).toMatchObject(programAt(T1));
			const reopened = nextBrnPopoverState(closing, opened, gone);
			expect(reopened.state).toMatchObject(programAt(null));
			expect(reopened.commands).toContainEqual({ type: 'start-positioning', anchor: null });
		},
	);

	const closedThenSuspended = [
		['in the render after the one that closed it', [openInput(false), suspendClosed]],
		['in the render that closed it', [suspendClosed]],
		['after its exit', [openInput(false), exit, suspendClosed]],
	] as const;

	describe.each(closedThenSuspended)('after the parent closed it and it was suspended %s', (_when, closed) => {
		it.each([
			['with the end of the suspension', [exit, resumeOpen], null],
			['after the end of the suspension', [exit, resumeClosed, openInput(true)], null],
		] as const)('is the parent when it opens again %s', (_how, opened, trigger) => {
			expect(after(mounted, ...hovered, ...closed, ...opened)).toMatchObject(programAt(trigger));
		});
	});

	it.each([
		['with the end of the suspension', [resumeOpen]],
		['after the end of the suspension', [resumeClosed, openInput(true)]],
	] as const)(
		'is the parent, and the popup stays at its trigger, when it opens again during its exit %s',
		(_how, opened) => {
			expect(after(mounted, ...hovered, openInput(false), suspendClosed, ...opened)).toMatchObject(programAt(T1));
			expect(after(mounted, ...hovered, suspendClosed, ...opened)).toMatchObject(programAt(T1));
		},
	);
});

describe('the instant close of a popover that is suspended', () => {
	const keyboard: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'keyboard', action: 'activate' };

	it('is kept when the suspension comes during the exit', () => {
		expect(brnPopoverInstant(after(free, press, keyboard), 'press-popup')).toBe('click');
		expect(brnPopoverInstant(after(free, press, keyboard, suspend), 'press-popup')).toBe('click');
		expect(brnPopoverInstant(after(free, press, keyboard, suspend, exit), 'press-popup')).toBe(
			brnPopoverInstant(after(free, press, keyboard, exit), 'press-popup'),
		);
	});

	it('is kept when the suspension also ends during the exit', () => {
		expect(brnPopoverInstant(after(free, press, keyboard, suspend, resume), 'press-popup')).toBe('click');
	});

	it('is kept when the parent answers a close and suspends it in one render', () => {
		const state = after(controlled, press, openInput(true), keyboard, suspendClosed);
		expect(brnPopoverInstant(state, 'press-popup')).toBe('click');
	});
});

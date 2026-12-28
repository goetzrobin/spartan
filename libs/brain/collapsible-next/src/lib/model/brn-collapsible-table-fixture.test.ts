import { brnMs, brnPx } from '@spartan-ng/brain/core';
import type {
	BrnCollapsibleContext,
	BrnCollapsibleEvent,
	BrnCollapsibleInlineStyle,
	BrnCollapsibleLive,
	BrnCollapsibleMeasurement,
	BrnCollapsibleShared,
	BrnCollapsibleSize,
	BrnCollapsibleState,
} from './brn-collapsible-model';
import { nextBrnCollapsibleState } from './brn-collapsible-steps';

type Panel = string;
type Presence = string;
type Source = string;
export type TestState = BrnCollapsibleState<Panel, Presence, Source>;
export type TestLive = BrnCollapsibleLive<Panel, Presence, Source>;
export type TestEvent = BrnCollapsibleEvent<Panel, Presence, Source>;

export const PANEL = 'p';
export const PRESENCE = 'r';
export const CHANGE = 3;
const STALE = 1;
export const PROPOSAL = 5;
export const SIZE: BrnCollapsibleSize = { width: brnPx(100), height: brnPx(40) };
export const HELD: BrnCollapsibleInlineStyle = { property: 'justify-content', value: 'center', priority: '' };
export const SUPPRESSED: BrnCollapsibleInlineStyle = { property: 'animation-name', value: '', priority: '' };
export const OVERRIDE: BrnCollapsibleInlineStyle = { property: 'transition-duration', value: '123ms', priority: '' };
const MEASURED = { kind: 'measured', size: SIZE } as const;

export const context: BrnCollapsibleContext = { disabled: false, controlled: false, revealDecisionDelay: brnMs(0) };

export const shared: BrnCollapsibleShared<Panel, Presence, Source> = {
	change: CHANGE,
	announced: PROPOSAL,
	proposal: { kind: 'none' },
	panel: { kind: 'attached', panel: PANEL, id: null, hiddenUntilFound: false, others: [] },
	presence: { kind: 'attached', presence: PRESENCE, keepMounted: false, view: 'created' },
	natural: { kind: 'unmeasured' },
};

const found: BrnCollapsibleShared<Panel, Presence, Source> = {
	...shared,
	panel: { kind: 'attached', panel: PANEL, id: null, hiddenUntilFound: true, others: [] },
};

function proposing(expanded: boolean, origin: 'press' | 'match'): BrnCollapsibleShared<Panel, Presence, Source> {
	return {
		...(origin === 'match' ? found : shared),
		proposal: {
			kind: 'pending',
			id: PROPOSAL,
			expanded,
			reason: origin === 'press' ? 'trigger-press' : 'none',
			origin,
			source: 'click',
		},
	};
}

const UNMOUNTED = { presence: { kind: 'attached', presence: PRESENCE, keepMounted: false, view: 'absent' } } as const;
const QUEUED = { presence: { kind: 'attached', presence: PRESENCE, keepMounted: false, view: 'queued' } } as const;
const REMOVING = { presence: { kind: 'attached', presence: PRESENCE, keepMounted: false, view: 'removing' } } as const;

export const starts = {
	closed: { ...shared, ...UNMOUNTED, kind: 'closed', motion: 'unknown', reveal: { kind: 'none' } },
	'closed+removing': { ...shared, ...REMOVING, kind: 'closed', motion: 'unknown', reveal: { kind: 'none' } },
	'closed+proposal': {
		...proposing(true, 'press'),
		...UNMOUNTED,
		kind: 'closed',
		motion: 'unknown',
		reveal: { kind: 'none' },
	},
	'closed~found': { ...found, kind: 'closed', motion: 'transition', reveal: { kind: 'none' } },
	'closed~found+proposal': {
		...proposing(true, 'match'),
		kind: 'closed',
		motion: 'transition',
		reveal: { kind: 'none' },
	},
	'closed/deciding~found': {
		...found,
		kind: 'closed',
		motion: 'transition',
		reveal: { kind: 'deciding', skipsMotion: true, startingStyle: 'dropped' },
	},
	'closed/reverting~found': {
		...found,
		kind: 'closed',
		motion: 'transition',
		reveal: { kind: 'reverting', startingStyle: 'dropped' },
	},
	'closed~found+queued': { ...found, ...QUEUED, kind: 'closed', motion: 'unknown', reveal: { kind: 'none' } },
	opening: { ...shared, kind: 'opening', instant: false },
	'opening+queued': { ...shared, ...QUEUED, kind: 'opening', instant: false },
	'opening/instant': { ...shared, kind: 'opening', instant: true },
	entering: { ...shared, kind: 'entering', extent: MEASURED, held: [HELD] },
	settling: { ...shared, kind: 'settling', extent: MEASURED, held: [OVERRIDE] },
	open: { ...shared, kind: 'open', mountAnimation: 'allowed', held: [] },
	'open/suppressed': { ...shared, kind: 'open', mountAnimation: 'suppressed', held: [] },
	'open+queued': { ...shared, ...QUEUED, kind: 'open', mountAnimation: 'allowed', held: [] },
	'open+proposal': { ...proposing(false, 'press'), kind: 'open', mountAnimation: 'allowed', held: [OVERRIDE] },
	closing: { ...shared, kind: 'closing', extent: { kind: 'auto' }, starting: false },
	leaving: { ...shared, kind: 'leaving', extent: MEASURED, motion: 'transition', starting: false },
	'ending/painting': { ...shared, kind: 'ending', extent: MEASURED, motion: 'transition', step: 'painting' },
	'ending/animating': { ...shared, kind: 'ending', extent: MEASURED, motion: 'animation', step: 'animating' },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, TestState>;

export type Row = keyof typeof starts;

export interface Column {
	readonly event: TestEvent;
	readonly context?: Partial<BrnCollapsibleContext>;
	readonly start?: (live: TestLive) => TestLive;
}

function withoutPanel(live: TestLive): TestLive {
	return { ...live, panel: { kind: 'detached' } };
}

function measurement(change: Partial<BrnCollapsibleMeasurement>): BrnCollapsibleMeasurement {
	return { motion: 'transition', size: SIZE, held: [], override: null, ...change };
}

export const columns = {
	initialized: { event: { type: 'initialized', expanded: true } },
	'initialized/collapsed': { event: { type: 'initialized', expanded: false } },
	'expanded-input-changed': { event: { type: 'expanded-input-changed', expanded: true } },
	'expanded-input-changed/collapsed': { event: { type: 'expanded-input-changed', expanded: false } },
	'expanded-input-changed/unbound': { event: { type: 'expanded-input-changed', expanded: undefined } },
	'trigger-pressed': { event: { type: 'trigger-pressed', source: 'click', triggerDisabled: false } },
	'trigger-pressed/disabled': {
		event: { type: 'trigger-pressed', source: 'click', triggerDisabled: false },
		context: { disabled: true },
	},
	'trigger-pressed/trigger-disabled': { event: { type: 'trigger-pressed', source: 'click', triggerDisabled: true } },
	'program-toggle': { event: { type: 'program-toggle', source: 'code' } },
	'program-toggle/disabled': { event: { type: 'program-toggle', source: 'code' }, context: { disabled: true } },
	'trigger-toggle': { event: { type: 'trigger-toggle', source: 'code', triggerDisabled: false } },
	'trigger-toggle/disabled': {
		event: { type: 'trigger-toggle', source: 'code', triggerDisabled: false },
		context: { disabled: true },
	},
	'trigger-toggle/trigger-disabled': { event: { type: 'trigger-toggle', source: 'code', triggerDisabled: true } },
	'match-found': { event: { type: 'match-found', panel: PANEL, source: 'beforematch' } },
	'match-found/disabled': {
		event: { type: 'match-found', panel: PANEL, source: 'beforematch' },
		context: { disabled: true },
	},
	'change-cancelled': { event: { type: 'change-cancelled', proposal: PROPOSAL } },
	'change-cancelled/stale': { event: { type: 'change-cancelled', proposal: STALE } },
	'change-announced': { event: { type: 'change-announced', proposal: PROPOSAL } },
	'change-announced/controlled': {
		event: { type: 'change-announced', proposal: PROPOSAL },
		context: { controlled: true },
	},
	'change-announced/stale': { event: { type: 'change-announced', proposal: STALE } },
	'panel-attached': {
		event: { type: 'panel-attached', panel: 'q', id: 'custom', hiddenUntilFound: false },
		start: withoutPanel,
	},
	'panel-attached/hidden-until-found': {
		event: { type: 'panel-attached', panel: 'q', id: null, hiddenUntilFound: true },
		start: withoutPanel,
	},
	'panel-attached/second': { event: { type: 'panel-attached', panel: 'q', id: 'custom', hiddenUntilFound: false } },
	'panel-attached/again': { event: { type: 'panel-attached', panel: PANEL, id: 'custom', hiddenUntilFound: false } },
	'panel-input-changed': {
		event: { type: 'panel-input-changed', panel: PANEL, id: 'renamed', hiddenUntilFound: false },
	},
	'panel-input-changed/hidden-until-found': {
		event: { type: 'panel-input-changed', panel: PANEL, id: null, hiddenUntilFound: true },
	},
	'panel-input-changed/other': {
		event: { type: 'panel-input-changed', panel: 'q', id: 'renamed', hiddenUntilFound: false },
	},
	'panel-detached': { event: { type: 'panel-detached', panel: PANEL } },
	'panel-detached/other': { event: { type: 'panel-detached', panel: 'q' } },
	'animation-suppressed': { event: { type: 'animation-suppressed', panel: PANEL, restore: SUPPRESSED } },
	'animation-suppressed/other': { event: { type: 'animation-suppressed', panel: 'q', restore: SUPPRESSED } },
	'presence-attached': { event: { type: 'presence-attached', presence: 's', keepMounted: false } },
	'presence-attached/keep-mounted': { event: { type: 'presence-attached', presence: 's', keepMounted: true } },
	'presence-input-changed': { event: { type: 'presence-input-changed', presence: PRESENCE, keepMounted: true } },
	'presence-input-changed/same': {
		event: { type: 'presence-input-changed', presence: PRESENCE, keepMounted: false },
	},
	'presence-input-changed/other': { event: { type: 'presence-input-changed', presence: 's', keepMounted: true } },
	'presence-detached': { event: { type: 'presence-detached', presence: PRESENCE } },
	'presence-detached/other': { event: { type: 'presence-detached', presence: 's' } },
	'mount-due': { event: { type: 'mount-due', presence: PRESENCE } },
	'mount-due/other': { event: { type: 'mount-due', presence: 's' } },
	'unmount-due': { event: { type: 'unmount-due', presence: PRESENCE } },
	'unmount-due/other': { event: { type: 'unmount-due', presence: 's' } },
	'panel-measured': { event: { type: 'panel-measured', panel: PANEL, change: CHANGE, measurement: measurement({}) } },
	'panel-measured/animation': {
		event: { type: 'panel-measured', panel: PANEL, change: CHANGE, measurement: measurement({ motion: 'animation' }) },
	},
	'panel-measured/none': {
		event: { type: 'panel-measured', panel: PANEL, change: CHANGE, measurement: measurement({ motion: 'none' }) },
	},
	'panel-measured/empty': {
		event: {
			type: 'panel-measured',
			panel: PANEL,
			change: CHANGE,
			measurement: measurement({ size: { width: brnPx(0), height: brnPx(0) } }),
		},
	},
	'panel-measured/held': {
		event: {
			type: 'panel-measured',
			panel: PANEL,
			change: CHANGE,
			measurement: measurement({ held: [HELD], override: OVERRIDE }),
		},
	},
	'panel-measured/stale': {
		event: { type: 'panel-measured', panel: PANEL, change: STALE, measurement: measurement({}) },
	},
	'panel-missing': { event: { type: 'panel-missing', change: CHANGE } },
	'panel-missing/stale': { event: { type: 'panel-missing', change: STALE } },
	'wait-ended/opening-frame': { event: { type: 'wait-ended', wait: { kind: 'opening-frame', change: CHANGE } } },
	'wait-ended/entered': { event: { type: 'wait-ended', wait: { kind: 'entered', change: CHANGE } } },
	'wait-ended/closing-frame': { event: { type: 'wait-ended', wait: { kind: 'closing-frame', change: CHANGE } } },
	'wait-ended/ending-frame': { event: { type: 'wait-ended', wait: { kind: 'ending-frame', change: CHANGE } } },
	'wait-ended/exited': { event: { type: 'wait-ended', wait: { kind: 'exited', change: CHANGE } } },
	'wait-ended/reveal-decision': {
		event: { type: 'wait-ended', wait: { kind: 'reveal-decision', change: CHANGE } },
	},
	'wait-ended/reveal-revert': { event: { type: 'wait-ended', wait: { kind: 'reveal-revert', change: CHANGE } } },
	'wait-ended/stale': { event: { type: 'wait-ended', wait: { kind: 'exited', change: STALE } } },
	'content-changed': { event: { type: 'content-changed', panel: PANEL } },
	'content-changed/other': { event: { type: 'content-changed', panel: 'q' } },
	'match-found/other': { event: { type: 'match-found', panel: 'q', source: 'beforematch' } },
	'wait-interrupted': { event: { type: 'wait-interrupted', wait: { kind: 'exited', change: CHANGE } } },
	'wait-interrupted/entered': { event: { type: 'wait-interrupted', wait: { kind: 'entered', change: CHANGE } } },
	'wait-interrupted/stale': { event: { type: 'wait-interrupted', wait: { kind: 'exited', change: STALE } } },
	'natural-measured': { event: { type: 'natural-measured', panel: PANEL, size: SIZE } },
	'natural-measured/other': { event: { type: 'natural-measured', panel: 'q', size: SIZE } },
	'natural-unavailable': { event: { type: 'natural-unavailable', panel: PANEL } },
	destroyed: { event: { type: 'destroyed' } },
} satisfies Record<string, Column>;

export type ColumnName = keyof typeof columns;

function detail(state: TestLive): string {
	switch (state.kind) {
		case 'closed': {
			return state.reveal.kind === 'none' ? '' : `/${state.reveal.kind}`;
		}
		case 'opening': {
			return state.instant ? '/instant' : '';
		}
		case 'open': {
			return state.mountAnimation === 'suppressed' ? '/suppressed' : '';
		}
		case 'ending': {
			return `/${state.step}`;
		}
		case 'entering':
		case 'settling':
		case 'closing':
		case 'leaving': {
			return '';
		}
	}
}

export function rowOf(state: TestState): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const found = state.panel.kind === 'attached' && state.panel.hiddenUntilFound ? '~found' : '';
	const proposal = state.proposal.kind === 'pending' ? '+proposal' : '';
	const view = state.presence.kind === 'attached' ? state.presence.view : 'created';
	const waiting = view === 'queued' || view === 'removing' ? `+${view}` : '';
	return `${state.kind}${detail(state)}${found}${proposal}${waiting}`;
}

function changes(before: TestState, after: TestState): Record<string, unknown> {
	const old: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(old[key]) !== JSON.stringify(value)),
	);
}

export function outcomeOf(row: Row, column: ColumnName): string {
	const sent: Column = columns[column];
	const origin: TestState = starts[row];
	const before = origin.kind !== 'destroyed' && sent.start !== undefined ? sent.start(origin) : origin;
	const step = nextBrnCollapsibleState(before, sent.event, { ...context, ...sent.context });
	return [rowOf(step.state), JSON.stringify(changes(before, step.state)), JSON.stringify(step.commands)].join(' | ');
}

import { brnInitialCollapsibleState, nextBrnCollapsibleState } from '@spartan-ng/brain/collapsible-next';
import { brnMs } from '@spartan-ng/brain/core';
import type {
	BrnAccordionContext,
	BrnAccordionEntry,
	BrnAccordionEvent,
	BrnAccordionLive,
	BrnAccordionPanels,
	BrnAccordionState,
} from './brn-accordion-model';
import { brnInitialAccordionState } from './brn-accordion-model';
import { nextBrnAccordionState } from './brn-accordion-steps';

export interface TestRefs {
	readonly item: string;
	readonly trigger: string;
	readonly panel: string;
	readonly presence: string;
	readonly lazy: string;
	readonly source: string;
}
export type TestState = BrnAccordionState<TestRefs>;
export type TestLive = BrnAccordionLive<TestRefs>;
export type TestEvent = BrnAccordionEvent<TestRefs>;
type TestEntry = BrnAccordionEntry<TestRefs>;

export const panels: BrnAccordionPanels<TestRefs> = {
	initial: brnInitialCollapsibleState(),
	update: nextBrnCollapsibleState,
};

export const context: BrnAccordionContext = {
	multiple: false,
	collapsible: true,
	disabled: false,
	controlled: false,
	revealDecisionDelay: brnMs(0),
};

export const PROPOSAL = 0;
const STALE = 9;

export function run(state: TestState, events: readonly TestEvent[], around: BrnAccordionContext = context): TestState {
	return events.reduce((current, event) => nextBrnAccordionState(current, event, around, panels).state, state);
}

function part(item: string): readonly TestEvent[] {
	return [
		{ type: 'item-attached', item, value: item, disabled: false, opened: false },
		{ type: 'trigger-attached', item, trigger: `t${item}`, id: null },
		{ type: 'presence-attached', item, presence: `r${item}`, keepMounted: null },
		{ type: 'panel-attached', item, panel: `p${item}`, id: null, hiddenUntilFound: null },
		{ type: 'lazy-attached', item, lazy: `l${item}` },
	];
}

const empty = run(brnInitialAccordionState<TestRefs>(), [
	{ type: 'initialized', value: ['b'], hiddenUntilFound: false, keepMounted: null },
]);
const items = run(empty, [...part('a'), ...part('b')]);
const asking = run(items, [
	{ type: 'panel-event', item: 'a', event: { type: 'trigger-pressed', source: 'click', triggerDisabled: false } },
]);
const proposing = run(asking, [
	{ type: 'panel-event', item: 'a', event: { type: 'change-announced', proposal: PROPOSAL } },
]);

export const starts = {
	settled: empty,
	'settled/items': items,
	'settled/asking': asking,
	proposing,
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, TestState>;

export type Row = keyof typeof starts;

export interface Column {
	readonly event: TestEvent;
	readonly context?: Partial<BrnAccordionContext>;
	readonly before?: readonly TestEvent[];
}

const press = { type: 'trigger-pressed', source: 'click', triggerDisabled: false } as const;

export const columns = {
	initialized: { event: { type: 'initialized', value: ['a'], hiddenUntilFound: false, keepMounted: null } },
	'initialized/keep-mounted-ignored': {
		event: { type: 'initialized', value: [], hiddenUntilFound: true, keepMounted: false },
	},
	'value-input-changed': { event: { type: 'value-input-changed', value: ['a'] } },
	'value-input-changed/empty': { event: { type: 'value-input-changed', value: [] } },
	'value-input-changed/unbound': { event: { type: 'value-input-changed', value: undefined } },
	'defaults-input-changed': {
		event: { type: 'defaults-input-changed', hiddenUntilFound: true, keepMounted: null },
	},
	'defaults-input-changed/keep-mounted': {
		event: { type: 'defaults-input-changed', hiddenUntilFound: false, keepMounted: true },
	},
	'defaults-input-changed/keep-mounted-ignored': {
		event: { type: 'defaults-input-changed', hiddenUntilFound: true, keepMounted: false },
	},
	'item-attached': { event: { type: 'item-attached', item: 'c', value: 'c', disabled: false, opened: false } },
	'item-attached/opened': { event: { type: 'item-attached', item: 'c', value: 'c', disabled: false, opened: true } },
	'item-attached/opened-controlled': {
		event: { type: 'item-attached', item: 'c', value: 'c', disabled: false, opened: true },
		context: { controlled: true },
	},
	'item-attached/again': { event: { type: 'item-attached', item: 'a', value: 'a', disabled: false, opened: true } },
	'item-input-changed': { event: { type: 'item-input-changed', item: 'a', value: 'a', disabled: true } },
	'item-input-changed/value': { event: { type: 'item-input-changed', item: 'b', value: 'z', disabled: false } },
	'item-input-changed/unknown': { event: { type: 'item-input-changed', item: 'z', value: 'z', disabled: true } },
	'item-opened-input-changed': { event: { type: 'item-opened-input-changed', item: 'a', opened: true } },
	'item-opened-input-changed/closed': { event: { type: 'item-opened-input-changed', item: 'b', opened: false } },
	'item-opened-input-changed/controlled': {
		event: { type: 'item-opened-input-changed', item: 'a', opened: true },
		context: { controlled: true },
	},
	'item-opened-input-changed/unknown': { event: { type: 'item-opened-input-changed', item: 'z', opened: true } },
	'item-detached': { event: { type: 'item-detached', item: 'b' } },
	'item-detached/closed': { event: { type: 'item-detached', item: 'a' } },
	'item-detached/unknown': { event: { type: 'item-detached', item: 'z' } },
	'items-ordered': { event: { type: 'items-ordered', items: ['b', 'a'] } },
	'items-ordered/same': { event: { type: 'items-ordered', items: ['a', 'b'] } },
	'trigger-attached': { event: { type: 'trigger-attached', item: 'a', trigger: 'second', id: 'custom' } },
	'trigger-input-changed': { event: { type: 'trigger-input-changed', item: 'a', trigger: 'ta', id: 'renamed' } },
	'trigger-input-changed/other': {
		event: { type: 'trigger-input-changed', item: 'a', trigger: 'second', id: 'renamed' },
	},
	'trigger-detached': { event: { type: 'trigger-detached', item: 'a', trigger: 'ta' } },
	'trigger-detached/other': { event: { type: 'trigger-detached', item: 'a', trigger: 'second' } },
	'panel-attached': {
		event: { type: 'panel-attached', item: 'a', panel: 'q', id: 'custom', hiddenUntilFound: null },
		before: [{ type: 'panel-detached', item: 'a', panel: 'pa' }],
	},
	'panel-attached/hidden-until-found': {
		event: { type: 'panel-attached', item: 'a', panel: 'q', id: null, hiddenUntilFound: true },
		before: [{ type: 'panel-detached', item: 'a', panel: 'pa' }],
	},
	'panel-attached/hidden-until-found-unmounting': {
		event: { type: 'panel-attached', item: 'a', panel: 'q', id: null, hiddenUntilFound: true },
		before: [
			{ type: 'panel-detached', item: 'a', panel: 'pa' },
			{ type: 'presence-input-changed', item: 'a', presence: 'ra', keepMounted: false },
		],
	},
	'panel-attached/visible-under-root-hidden-until-found': {
		event: { type: 'panel-attached', item: 'a', panel: 'q', id: null, hiddenUntilFound: false },
		before: [
			{ type: 'panel-detached', item: 'a', panel: 'pa' },
			{ type: 'defaults-input-changed', hiddenUntilFound: true, keepMounted: null },
		],
	},
	'panel-attached/second': {
		event: { type: 'panel-attached', item: 'a', panel: 'q', id: null, hiddenUntilFound: true },
	},
	'panel-attached/unknown': {
		event: { type: 'panel-attached', item: 'z', panel: 'q', id: null, hiddenUntilFound: null },
	},
	'panel-input-changed': {
		event: { type: 'panel-input-changed', item: 'a', panel: 'pa', id: 'renamed', hiddenUntilFound: null },
	},
	'panel-input-changed/hidden-until-found': {
		event: { type: 'panel-input-changed', item: 'a', panel: 'pa', id: null, hiddenUntilFound: true },
	},
	'panel-input-changed/other': {
		event: { type: 'panel-input-changed', item: 'a', panel: 'q', id: null, hiddenUntilFound: true },
	},
	'panel-detached': { event: { type: 'panel-detached', item: 'a', panel: 'pa' } },
	'panel-detached/visible-under-root-hidden-until-found': {
		event: { type: 'panel-detached', item: 'a', panel: 'pa' },
		before: [
			{ type: 'defaults-input-changed', hiddenUntilFound: true, keepMounted: null },
			{ type: 'panel-input-changed', item: 'a', panel: 'pa', id: null, hiddenUntilFound: false },
		],
	},
	'panel-detached/other': { event: { type: 'panel-detached', item: 'a', panel: 'q' } },
	'presence-attached': { event: { type: 'presence-attached', item: 'a', presence: 's', keepMounted: null } },
	'presence-attached/root-hidden-until-found': {
		event: { type: 'presence-attached', item: 'a', presence: 's', keepMounted: null },
		before: [
			{ type: 'panel-detached', item: 'a', panel: 'pa' },
			{ type: 'defaults-input-changed', hiddenUntilFound: true, keepMounted: null },
		],
	},
	'presence-attached/root-unmounting-panel-hidden-until-found': {
		event: { type: 'presence-attached', item: 'a', presence: 's', keepMounted: null },
		before: [
			{ type: 'defaults-input-changed', hiddenUntilFound: false, keepMounted: false },
			{ type: 'panel-input-changed', item: 'a', panel: 'pa', id: null, hiddenUntilFound: true },
		],
	},
	'presence-attached/keep-mounted': {
		event: { type: 'presence-attached', item: 'a', presence: 's', keepMounted: true },
	},
	'presence-input-changed': {
		event: { type: 'presence-input-changed', item: 'a', presence: 'ra', keepMounted: true },
	},
	'presence-input-changed/other': {
		event: { type: 'presence-input-changed', item: 'a', presence: 's', keepMounted: true },
	},
	'presence-detached': { event: { type: 'presence-detached', item: 'a', presence: 'ra' } },
	'presence-detached/other': { event: { type: 'presence-detached', item: 'a', presence: 's' } },
	'lazy-attached': { event: { type: 'lazy-attached', item: 'a', lazy: 'm' } },
	'lazy-attached/open': { event: { type: 'lazy-attached', item: 'b', lazy: 'm' } },
	'lazy-attached/again': { event: { type: 'lazy-attached', item: 'a', lazy: 'la' } },
	'lazy-attached/unknown': { event: { type: 'lazy-attached', item: 'z', lazy: 'm' } },
	'lazy-detached': { event: { type: 'lazy-detached', item: 'a', lazy: 'la' } },
	'lazy-detached/other': { event: { type: 'lazy-detached', item: 'a', lazy: 'm' } },
	'panel-event/trigger-pressed': { event: { type: 'panel-event', item: 'a', event: press } },
	'panel-event/trigger-pressed-open': { event: { type: 'panel-event', item: 'b', event: press } },
	'panel-event/trigger-pressed-trigger-disabled': {
		event: { type: 'panel-event', item: 'b', event: { ...press, triggerDisabled: true } },
	},
	'panel-event/trigger-pressed-disabled': {
		event: { type: 'panel-event', item: 'b', event: press },
		context: { disabled: true },
	},
	'panel-event/trigger-pressed-item-disabled': {
		event: { type: 'panel-event', item: 'b', event: press },
		before: [{ type: 'item-input-changed', item: 'b', value: 'b', disabled: true }],
	},
	'panel-event/trigger-pressed-locked': {
		event: { type: 'panel-event', item: 'b', event: press },
		context: { collapsible: false },
	},
	'panel-event/trigger-pressed-unknown': { event: { type: 'panel-event', item: 'z', event: press } },
	'panel-event/program-toggle': {
		event: { type: 'panel-event', item: 'b', event: { type: 'program-toggle' } },
	},
	'panel-event/trigger-toggle': {
		event: { type: 'panel-event', item: 'b', event: { type: 'trigger-toggle', triggerDisabled: false } },
	},
	'panel-event/trigger-toggle-trigger-disabled': {
		event: { type: 'panel-event', item: 'b', event: { type: 'trigger-toggle', triggerDisabled: true } },
	},
	'panel-event/change-announced-already-open': {
		event: { type: 'panel-event', item: 'a', event: { type: 'change-announced', proposal: PROPOSAL } },
		before: [{ type: 'value-input-changed', value: ['a'] }],
	},
	'panel-event/change-announced-single-holding-two': {
		event: { type: 'panel-event', item: 'b', event: { type: 'change-announced', proposal: PROPOSAL } },
		before: [
			{ type: 'value-input-changed', value: ['a', 'b'] },
			{ type: 'panel-event', item: 'b', event: press },
		],
	},
	'panel-event/change-announced': {
		event: { type: 'panel-event', item: 'a', event: { type: 'change-announced', proposal: PROPOSAL } },
	},
	'panel-event/change-announced-multiple': {
		event: { type: 'panel-event', item: 'a', event: { type: 'change-announced', proposal: PROPOSAL } },
		context: { multiple: true },
	},
	'panel-event/change-announced-stale': {
		event: { type: 'panel-event', item: 'a', event: { type: 'change-announced', proposal: STALE } },
	},
	'panel-event/change-cancelled': {
		event: { type: 'panel-event', item: 'a', event: { type: 'change-cancelled', proposal: PROPOSAL } },
	},
	'panel-event/change-announced-second': {
		event: { type: 'panel-event', item: 'b', event: { type: 'change-announced', proposal: PROPOSAL } },
		before: [{ type: 'panel-event', item: 'b', event: press }],
	},
	'panel-event/match-found': {
		event: { type: 'panel-event', item: 'a', event: { type: 'match-found', panel: 'pa', source: 'beforematch' } },
	},
	'panel-event/match-found-disabled': {
		event: { type: 'panel-event', item: 'a', event: { type: 'match-found', panel: 'pa', source: 'beforematch' } },
		context: { disabled: true },
	},
	'panel-event/content-changed': {
		event: { type: 'panel-event', item: 'b', event: { type: 'content-changed', panel: 'pb' } },
	},
	'item-open-requested': { event: { type: 'item-open-requested', item: 'b', open: false } },
	'item-open-requested/same': { event: { type: 'item-open-requested', item: 'b', open: true } },
	'item-open-requested/disabled': {
		event: { type: 'item-open-requested', item: 'b', open: false },
		context: { disabled: true },
	},
	'item-open-requested/unknown': { event: { type: 'item-open-requested', item: 'z', open: true } },
	'all-open-requested': { event: { type: 'all-open-requested', open: true } },
	'all-open-requested/multiple': { event: { type: 'all-open-requested', open: true }, context: { multiple: true } },
	'all-open-requested/close': { event: { type: 'all-open-requested', open: false } },
	'all-open-requested/close-locked': {
		event: { type: 'all-open-requested', open: false },
		context: { collapsible: false },
	},
	'all-open-requested/disabled': { event: { type: 'all-open-requested', open: false }, context: { disabled: true } },
	'value-change-cancelled': { event: { type: 'value-change-cancelled', proposal: PROPOSAL } },
	'value-change-cancelled/stale': { event: { type: 'value-change-cancelled', proposal: STALE } },
	'value-change-announced': { event: { type: 'value-change-announced', proposal: PROPOSAL } },
	'value-change-announced/controlled': {
		event: { type: 'value-change-announced', proposal: PROPOSAL },
		context: { controlled: true },
	},
	'value-change-announced/item-gone': {
		event: { type: 'value-change-announced', proposal: PROPOSAL },
		before: [{ type: 'item-detached', item: 'a' }],
	},
	'value-change-announced/stale': { event: { type: 'value-change-announced', proposal: STALE } },
	destroyed: { event: { type: 'destroyed' } },
} satisfies Record<string, Column>;

export type ColumnName = keyof typeof columns;

export function rowOf(state: TestState): string {
	return state.kind;
}

function changed(before: object, after: object): Record<string, unknown> {
	const old: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(old[key]) !== JSON.stringify(value)),
	);
}

function entryChanges(before: TestEntry | undefined, after: TestEntry): Record<string, unknown> {
	if (before === undefined) return { ...after, panel: after.panel.kind };
	const { panel, ...rest } = changed(before, after);
	return panel === undefined ? rest : { ...rest, panel: changed(before.panel, after.panel) };
}

function entriesChanges(before: readonly TestEntry[], after: readonly TestEntry[]): Record<string, unknown> {
	const order = after.map((entry) => entry.item).join(',');
	const moved = before.map((entry) => entry.item).join(',') === order ? {} : { order };
	const each = after.flatMap((entry) => {
		const changes = entryChanges(
			before.find((candidate) => candidate.item === entry.item),
			entry,
		);
		return Object.keys(changes).length === 0 ? [] : [[entry.item, changes] as const];
	});
	return { ...moved, ...Object.fromEntries(each) };
}

export function changes(before: TestState, after: TestState): Record<string, unknown> {
	if (before.kind === 'destroyed' || after.kind === 'destroyed') return changed(before, after);
	const { entries, ...rest } = changed(before, after);
	return entries === undefined ? rest : { ...rest, entries: entriesChanges(before.entries, after.entries) };
}

export function outcomeOf(row: Row, column: ColumnName): string {
	const sent: Column = columns[column];
	const around = { ...context, ...sent.context };
	const before = run(starts[row], sent.before ?? [], around);
	const step = nextBrnAccordionState(before, sent.event, around, panels);
	return [rowOf(step.state), JSON.stringify(changes(before, step.state)), JSON.stringify(step.commands)].join(' | ');
}

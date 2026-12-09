import {
	brnAccordionKept,
	brnAccordionMoved,
	brnAccordionProposed,
	brnAccordionToggled,
	brnAccordionWith,
	brnAccordionWithout,
} from './brn-accordion-changes';
import { brnAccordionHolds } from './brn-accordion-derived';
import type {
	BrnAccordionChangeReason,
	BrnAccordionContext,
	BrnAccordionEntry,
	BrnAccordionLive,
	BrnAccordionPanels,
	BrnAccordionRefs,
	BrnAccordionStep,
	BrnAccordionTriggerSlot,
} from './brn-accordion-model';
import {
	brnAccordionEntryAligned,
	type BrnAccordionEntryStep,
	brnAccordionEntryThen,
	brnAccordionPanelStepped,
	type BrnAccordionSurroundings,
	brnAccordionSurroundings,
} from './brn-accordion-panels';

type Live<R extends BrnAccordionRefs> = BrnAccordionLive<R>;
type Step<R extends BrnAccordionRefs> = BrnAccordionStep<R>;
type Entry<R extends BrnAccordionRefs> = BrnAccordionEntry<R>;

interface Pending<R extends BrnAccordionRefs> {
	readonly reason: BrnAccordionChangeReason;
	readonly source: R['source'] | null;
}

const UNSOURCED = { reason: 'none', source: null } as const;

function pendingOf<R extends BrnAccordionRefs>(entry: Entry<R>): Pending<R> {
	const panel = entry.panel;
	if (panel.kind === 'destroyed' || panel.proposal.kind !== 'pending') return UNSOURCED;
	return { reason: panel.proposal.reason, source: panel.proposal.source };
}

function replaced<R extends BrnAccordionRefs>(state: Live<R>, before: Entry<R>, after: Entry<R>): Live<R> {
	if (before === after) return state;
	return { ...state, entries: state.entries.map((entry) => (entry === before ? after : entry)) };
}

export function brnAccordionEntryStepped<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
	change: (entry: Entry<R>, around: BrnAccordionSurroundings<R>) => BrnAccordionEntryStep<R>,
): Step<R> {
	const entry = state.entries.find((candidate) => candidate.item === item);
	if (entry === undefined) return brnAccordionKept(state);
	const around = brnAccordionSurroundings(state, context, panels);
	const pending = pendingOf(entry);
	const stepped = brnAccordionEntryThen(change(entry, around), (next) => brnAccordionEntryAligned(next, around));
	const held = replaced(state, entry, stepped.entry);
	const [ask] = stepped.asks;
	if (ask === undefined || brnAccordionHolds(state.value, entry.value) === ask.expanded) {
		return { state: held, commands: stepped.commands };
	}
	const proposed = brnAccordionProposed(
		held,
		brnAccordionToggled(state.value, entry.value, ask.expanded, context),
		pending.reason,
		pending.source,
		[{ item, expanded: ask.expanded }],
	);
	return { state: proposed.state, commands: [...stepped.commands, ...proposed.commands] };
}

export function brnAccordionItemAttached<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	value: unknown,
	disabled: boolean,
	opened: boolean,
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): Step<R> {
	if (state.entries.some((entry) => entry.item === item)) return brnAccordionKept(state);
	const starts = opened && !context.controlled ? brnAccordionWith(state.value, value, context) : state.value;
	const blank: Entry<R> = {
		item,
		value,
		disabled,
		trigger: { kind: 'unregistered' },
		hiddenUntilFound: null,
		keepMounted: null,
		lazies: [],
		panel: panels.initial,
	};
	const joined: Live<R> = { ...state, value: starts, entries: [...state.entries, blank] };
	const around = brnAccordionSurroundings(joined, context, panels);
	const entered = brnAccordionPanelStepped(
		blank,
		{ type: 'initialized', expanded: brnAccordionHolds(starts, value) },
		around,
	);
	const moved = brnAccordionMoved(replaced(joined, blank, entered.entry), starts, context, panels);
	return { state: moved.state, commands: [...entered.commands, ...moved.commands] };
}

export function brnAccordionItemInputChanged<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	value: unknown,
	disabled: boolean,
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): Step<R> {
	const entry = state.entries.find((candidate) => candidate.item === item);
	if (entry === undefined) return brnAccordionKept(state);
	if (entry.value === value && entry.disabled === disabled) return brnAccordionKept(state);
	return brnAccordionMoved(replaced(state, entry, { ...entry, value, disabled }), state.value, context, panels);
}

export function brnAccordionItemOpenedInputChanged<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	opened: boolean,
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): Step<R> {
	const entry = state.entries.find((candidate) => candidate.item === item);
	if (entry === undefined || context.controlled) return brnAccordionKept(state);
	const value = opened
		? brnAccordionWith(state.value, entry.value, context)
		: brnAccordionWithout(state.value, entry.value);
	return brnAccordionMoved(state, value, context, panels);
}

export function brnAccordionItemDetached<R extends BrnAccordionRefs>(state: Live<R>, item: R['item']): Step<R> {
	if (!state.entries.some((entry) => entry.item === item)) return brnAccordionKept(state);
	return brnAccordionKept({ ...state, entries: state.entries.filter((entry) => entry.item !== item) });
}

export function brnAccordionItemsOrdered<R extends BrnAccordionRefs>(
	state: Live<R>,
	items: readonly R['item'][],
): Step<R> {
	const listed = items.flatMap((item) => state.entries.filter((entry) => entry.item === item));
	const entries = [...listed, ...state.entries.filter((entry) => !listed.includes(entry))];
	if (entries.every((entry, index) => entry === state.entries[index])) return brnAccordionKept(state);
	return brnAccordionKept({ ...state, entries });
}

function triggered<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	next: (slot: BrnAccordionTriggerSlot<R>) => BrnAccordionTriggerSlot<R>,
): Step<R> {
	const entry = state.entries.find((candidate) => candidate.item === item);
	if (entry === undefined) return brnAccordionKept(state);
	const trigger = next(entry.trigger);
	return brnAccordionKept(trigger === entry.trigger ? state : replaced(state, entry, { ...entry, trigger }));
}

export function brnAccordionTriggerAttached<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	trigger: R['trigger'],
	id: string | null,
	disabled: boolean,
): Step<R> {
	return triggered(state, item, () => ({ kind: 'attached', trigger, id, disabled }));
}

export function brnAccordionTriggerInputChanged<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	trigger: R['trigger'],
	id: string | null,
	disabled: boolean,
): Step<R> {
	return triggered(state, item, (slot) =>
		slot.kind === 'attached' && slot.trigger === trigger && (slot.id !== id || slot.disabled !== disabled)
			? { ...slot, id, disabled }
			: slot,
	);
}

export function brnAccordionTriggerDetached<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	trigger: R['trigger'],
): Step<R> {
	return triggered(state, item, (slot) =>
		slot.kind === 'attached' && slot.trigger === trigger ? { kind: 'detached' } : slot,
	);
}

export function brnAccordionItemOpenRequested<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	open: boolean,
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): Step<R> {
	return brnAccordionEntryStepped(state, item, context, panels, (entry, around) =>
		brnAccordionHolds(state.value, entry.value) === open
			? { entry, commands: [], asks: [] }
			: brnAccordionPanelStepped(entry, { type: 'program-toggle' }, around),
	);
}

export function brnAccordionLazyAttached<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	lazy: R['lazy'],
): Step<R> {
	const entry = state.entries.find((candidate) => candidate.item === item);
	if (entry === undefined || entry.lazies.some((known) => known.lazy === lazy)) return brnAccordionKept(state);
	return brnAccordionKept(replaced(state, entry, { ...entry, lazies: [...entry.lazies, { lazy, rendered: false }] }));
}

export function brnAccordionLazyDetached<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	lazy: R['lazy'],
): Step<R> {
	const entry = state.entries.find((candidate) => candidate.item === item);
	if (!entry?.lazies.some((known) => known.lazy === lazy)) return brnAccordionKept(state);
	return brnAccordionKept(
		replaced(state, entry, { ...entry, lazies: entry.lazies.filter((known) => known.lazy !== lazy) }),
	);
}

export function brnAccordionLazyRendered<R extends BrnAccordionRefs>(step: Step<R>): Step<R> {
	const state = step.state;
	if (state.kind === 'destroyed') return step;
	const due = state.entries.filter(
		(entry) => brnAccordionHolds(state.value, entry.value) && entry.lazies.some((known) => !known.rendered),
	);
	if (due.length === 0) return step;
	return {
		state: {
			...state,
			entries: state.entries.map((entry) =>
				due.includes(entry)
					? { ...entry, lazies: entry.lazies.map((known) => ({ lazy: known.lazy, rendered: true })) }
					: entry,
			),
		},
		commands: [
			...step.commands,
			...due.flatMap((entry) =>
				entry.lazies
					.filter((known) => !known.rendered)
					.map((known) => ({ type: 'render-lazy', lazy: known.lazy }) as const),
			),
		],
	};
}

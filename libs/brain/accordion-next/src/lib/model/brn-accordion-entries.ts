import {
	brnAccordionKept,
	brnAccordionMoved,
	brnAccordionProposed,
	brnAccordionToggled,
} from './brn-accordion-changes';
import { brnAccordionHolds } from './brn-accordion-derived';
import type {
	BrnAccordionCommand,
	BrnAccordionContext,
	BrnAccordionEntry,
	BrnAccordionLazy,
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
	const stepped = brnAccordionEntryThen(change(entry, around), (next) => brnAccordionEntryAligned(next, around));
	const held = replaced(state, entry, stepped.entry);
	const [ask] = stepped.asks;
	if (ask === undefined || brnAccordionHolds(state.value, entry.value) === ask.expanded) {
		return { state: held, commands: stepped.commands };
	}
	const proposed = brnAccordionProposed(
		held,
		brnAccordionToggled(state.value, entry.value, ask.expanded, context),
		ask.reason,
		ask.source,
		[{ item, expanded: ask.expanded }],
	);
	return { state: proposed.state, commands: [...stepped.commands, ...proposed.commands] };
}

export function brnAccordionItemAttached<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	value: unknown,
	disabled: boolean,
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): Step<R> {
	if (state.entries.some((entry) => entry.item === item)) return brnAccordionKept(state);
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
	const joined: Live<R> = { ...state, entries: [...state.entries, blank] };
	const around = brnAccordionSurroundings(joined, context, panels);
	const entered = brnAccordionPanelStepped(
		blank,
		{ type: 'initialized', expanded: brnAccordionHolds(state.value, value) },
		around,
	);
	const moved = brnAccordionMoved(replaced(joined, blank, entered.entry), state.value, context, panels);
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
	source: R['source'],
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): Step<R> {
	return brnAccordionEntryStepped(state, item, context, panels, (entry, around) =>
		brnAccordionHolds(state.value, entry.value) === open
			? { entry, commands: [], asks: [] }
			: brnAccordionPanelStepped(entry, { type: 'program-toggle', source }, around),
	);
}

export function brnAccordionLazyAttached<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	lazy: R['lazy'],
): Step<R> {
	const entry = state.entries.find((candidate) => candidate.item === item);
	if (entry === undefined || entry.lazies.some((known) => known.lazy === lazy)) return brnAccordionKept(state);
	return brnAccordionKept(replaced(state, entry, { ...entry, lazies: [...entry.lazies, { lazy, view: 'absent' }] }));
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

function lazyWaits<R extends BrnAccordionRefs>({ view }: BrnAccordionLazy<R>): boolean {
	switch (view) {
		case 'absent': {
			return true;
		}
		case 'queued':
		case 'created': {
			return false;
		}
	}
}

function lazyIsQueued<R extends BrnAccordionRefs>({ view }: BrnAccordionLazy<R>): boolean {
	switch (view) {
		case 'queued': {
			return true;
		}
		case 'absent':
		case 'created': {
			return false;
		}
	}
}

function lazyMarked<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	matches: (known: BrnAccordionLazy<R>) => boolean,
	view: BrnAccordionLazy<R>['view'],
): Entry<R> {
	return { ...entry, lazies: entry.lazies.map((known) => (matches(known) ? { lazy: known.lazy, view } : known)) };
}

export function brnAccordionLazyDue<R extends BrnAccordionRefs>(
	state: Live<R>,
	item: R['item'],
	lazy: R['lazy'],
): Step<R> {
	const entry = state.entries.find((candidate) => candidate.item === item);
	const due = (known: BrnAccordionLazy<R>) => known.lazy === lazy && lazyIsQueued(known);
	if (!entry?.lazies.some(due)) return brnAccordionKept(state);
	return {
		state: replaced(state, entry, lazyMarked(entry, due, 'created')),
		commands: [{ type: 'render-lazy', lazy }],
	};
}

function lazyFollowed<R extends BrnAccordionRefs>(entry: Entry<R>, open: boolean): Entry<R> {
	if (open) return entry.lazies.some(lazyWaits) ? lazyMarked(entry, lazyWaits, 'queued') : entry;
	return entry.lazies.some(lazyIsQueued) ? lazyMarked(entry, lazyIsQueued, 'absent') : entry;
}

function queues<R extends BrnAccordionRefs>(command: BrnAccordionCommand<R>): boolean {
	if (command.type !== 'panel-command') return false;
	return command.command.type === 'queue-mount' || command.command.type === 'queue-unmount';
}

export function brnAccordionCreationsQueued<R extends BrnAccordionRefs>(step: Step<R>): Step<R> {
	const state = step.state;
	if (state.kind === 'destroyed') return step;
	const lazies = state.entries.flatMap((entry) =>
		brnAccordionHolds(state.value, entry.value)
			? entry.lazies.filter(lazyWaits).map(({ lazy }) => ({ type: 'queue-lazy', item: entry.item, lazy }) as const)
			: [],
	);
	const entries = state.entries.map((entry) => lazyFollowed(entry, brnAccordionHolds(state.value, entry.value)));
	const unchanged = entries.every((entry, index) => entry === state.entries[index]);
	return {
		state: unchanged ? state : { ...state, entries },
		commands: [...step.commands.filter(queues), ...lazies, ...step.commands.filter((command) => !queues(command))],
	};
}

import { brnAccordionHolds, brnAccordionLocks } from './brn-accordion-derived';
import type {
	BrnAccordionChangeReason,
	BrnAccordionCommand,
	BrnAccordionContext,
	BrnAccordionEntry,
	BrnAccordionItemChange,
	BrnAccordionLive,
	BrnAccordionPanels,
	BrnAccordionRefs,
	BrnAccordionStep,
	BrnAccordionValue,
} from './brn-accordion-model';
import {
	brnAccordionEntryAligned,
	brnAccordionEntryKept,
	brnAccordionEntryThen,
	brnAccordionPanelStepped,
	brnAccordionSurroundings,
} from './brn-accordion-panels';

type Live<R extends BrnAccordionRefs> = BrnAccordionLive<R>;
type Step<R extends BrnAccordionRefs> = BrnAccordionStep<R>;
type Command<R extends BrnAccordionRefs> = BrnAccordionCommand<R>;
type Entry<R extends BrnAccordionRefs> = BrnAccordionEntry<R>;

export type BrnAccordionArrival = 'initial' | 'moved';

export function brnAccordionKept<R extends BrnAccordionRefs>(state: Live<R>): Step<R> {
	return { state, commands: [] };
}

export function brnAccordionWith(
	value: BrnAccordionValue,
	itemValue: unknown,
	context: BrnAccordionContext,
): BrnAccordionValue {
	if (!context.multiple) return [itemValue];
	return brnAccordionHolds(value, itemValue) ? value : [...value, itemValue];
}

export function brnAccordionWithout(value: BrnAccordionValue, itemValue: unknown): BrnAccordionValue {
	return brnAccordionHolds(value, itemValue) ? value.filter((held) => held !== itemValue) : value;
}

export function brnAccordionToggled(
	value: BrnAccordionValue,
	itemValue: unknown,
	expanded: boolean,
	context: BrnAccordionContext,
): BrnAccordionValue {
	if (expanded) return brnAccordionWith(value, itemValue, context);
	return context.multiple ? brnAccordionWithout(value, itemValue) : [];
}

export function brnAccordionSettled<R extends BrnAccordionRefs>(
	state: Live<R>,
	arrival: BrnAccordionArrival,
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): Step<R> {
	const around = brnAccordionSurroundings(state, context, panels);
	const steps = state.entries.map((entry) => {
		const expanded = brnAccordionHolds(state.value, entry.value);
		const started =
			arrival === 'initial'
				? brnAccordionPanelStepped(entry, { type: 'initialized', expanded }, around)
				: brnAccordionEntryKept(entry);
		const moved = brnAccordionEntryThen(started, (next) =>
			brnAccordionPanelStepped(next, { type: 'expanded-input-changed', expanded }, around),
		);
		return brnAccordionEntryThen(moved, (next) => brnAccordionEntryAligned(next, around));
	});
	const entries: readonly Entry<R>[] = steps.map((step) => step.entry);
	const unchanged = entries.every((entry, index) => entry === state.entries[index]);
	return {
		state: unchanged ? state : { ...state, entries },
		commands: steps.flatMap((step) => step.commands),
	};
}

export function brnAccordionMoved<R extends BrnAccordionRefs>(
	state: Live<R>,
	value: BrnAccordionValue,
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): Step<R> {
	return brnAccordionSettled(value === state.value ? state : { ...state, value }, 'moved', context, panels);
}

export function brnAccordionProposed<R extends BrnAccordionRefs>(
	state: Live<R>,
	value: BrnAccordionValue,
	reason: BrnAccordionChangeReason,
	source: R['source'],
	changes: readonly BrnAccordionItemChange<R>[],
): Step<R> {
	switch (state.kind) {
		case 'proposing': {
			return brnAccordionKept(state);
		}
		case 'settled': {
			const id = state.announced;
			return {
				state: {
					...state,
					kind: 'proposing',
					announced: id + 1,
					proposal: { id, value, reason, source, changes },
				},
				commands: [{ type: 'announce-value-change', proposal: id, value, reason, source }],
			};
		}
	}
}

function settledOf<R extends BrnAccordionRefs>(state: Live<R>): Live<R> {
	return {
		kind: 'settled',
		value: state.value,
		hiddenUntilFound: state.hiddenUntilFound,
		keepMounted: state.keepMounted,
		entries: state.entries,
		announced: state.announced,
	};
}

export function brnAccordionValueCancelled<R extends BrnAccordionRefs>(state: Live<R>, proposal: number): Step<R> {
	switch (state.kind) {
		case 'settled': {
			return brnAccordionKept(state);
		}
		case 'proposing': {
			return state.proposal.id === proposal ? brnAccordionKept(settledOf(state)) : brnAccordionKept(state);
		}
	}
}

export function brnAccordionValueAnnounced<R extends BrnAccordionRefs>(
	state: Live<R>,
	proposal: number,
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): Step<R> {
	switch (state.kind) {
		case 'settled': {
			return brnAccordionKept(state);
		}
		case 'proposing': {
			const accepted = state.proposal;
			if (accepted.id !== proposal) return brnAccordionKept(state);
			const emitted: readonly Command<R>[] = [
				{ type: 'emit-value-change', value: accepted.value },
				...accepted.changes
					.filter((change) => state.entries.some((entry) => entry.item === change.item))
					.map(
						(change) =>
							({
								type: 'panel-command',
								item: change.item,
								command: {
									type: 'emit-change',
									expanded: change.expanded,
									reason: accepted.reason,
									source: accepted.source,
								},
							}) as const,
					),
			];
			const settled = settledOf(state);
			if (context.controlled) return { state: settled, commands: emitted };
			const moved = brnAccordionMoved(settled, accepted.value, context, panels);
			return { state: moved.state, commands: [...emitted, ...moved.commands] };
		}
	}
}

export function brnAccordionAllRequested<R extends BrnAccordionRefs>(
	state: Live<R>,
	open: boolean,
	source: R['source'],
	context: BrnAccordionContext,
): Step<R> {
	if (context.disabled) return brnAccordionKept(state);
	if (open && !context.multiple) return { state, commands: [{ type: 'warn-open-all-single' }] };
	const moving = state.entries.filter((entry) => {
		const held = brnAccordionHolds(state.value, entry.value);
		return !entry.disabled && held !== open && !brnAccordionLocks(held, context);
	});
	if (moving.length === 0) return brnAccordionKept(state);
	const value = moving.reduce(
		(next, entry) => (open ? brnAccordionWith(next, entry.value, context) : brnAccordionWithout(next, entry.value)),
		state.value,
	);
	return brnAccordionProposed(
		state,
		value,
		'none',
		source,
		moving.map((entry) => ({ item: entry.item, expanded: open })),
	);
}

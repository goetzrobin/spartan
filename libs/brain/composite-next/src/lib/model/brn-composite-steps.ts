import { type BrnCompositeKeyOutcome, brnCompositeKeyOutcome } from './brn-composite-keys';
import {
	BRN_COMPOSITE_NO_INDEX,
	brnCompositeBlocked,
	brnCompositeFallbackIndex,
	brnCompositeSlotOf,
	brnCompositeSlots,
	brnCompositeViewOf,
} from './brn-composite-list';
import {
	type BrnCompositeCommand,
	type BrnCompositeContext,
	type BrnCompositeEvent,
	type BrnCompositeKeyPress,
	type BrnCompositeLoopAnswer,
	type BrnCompositeResult,
	type BrnCompositeState,
	type BrnCompositeStep,
} from './brn-composite-model';
import {
	brnCompositeAdded,
	brnCompositeChanged,
	brnCompositeFirstLook,
	brnCompositeIndicesChanged,
	brnCompositeObserved,
	brnCompositeRemoved,
	brnCompositeSettled,
	brnCompositeSynced,
} from './brn-composite-relist';

type State<Item> = BrnCompositeState<Item>;
type Command<Item> = BrnCompositeCommand<Item>;
type Step<Item> = BrnCompositeStep<Item>;

const UNHANDLED: BrnCompositeResult = { preventDefault: false, stopPropagation: false };

function stay<Item>(state: State<Item>): Step<Item> {
	return { state, commands: [], result: UNHANDLED };
}

function reported<Item>(
	previous: State<Item>,
	state: State<Item>,
	commands: readonly Command<Item>[] = [],
	result: BrnCompositeResult = UNHANDLED,
): Step<Item> {
	const report: Command<Item>[] =
		state.index === previous.index ? [] : [{ type: 'report-highlight', index: state.index }];
	return { state, commands: [...report, ...commands], result };
}

function highlighted<Item>(state: State<Item>, index: number): State<Item> {
	return brnCompositeSettled({ ...state, kind: 'pointed', index });
}

function keyPressed<Item>(
	state: State<Item>,
	press: BrnCompositeKeyPress,
	context: BrnCompositeContext,
	answers: readonly BrnCompositeLoopAnswer[],
): Step<Item> {
	const view = brnCompositeViewOf(state);
	const settledLoop: State<Item> = state.pendingLoop === null ? state : { ...state, pendingLoop: null };
	const handled: BrnCompositeResult = { preventDefault: true, stopPropagation: context.stopEventPropagation };
	const outcome: BrnCompositeKeyOutcome = press.cancelled
		? { kind: 'ignored' }
		: brnCompositeKeyOutcome(view, state.index, press, context, answers);
	switch (outcome.kind) {
		case 'ignored': {
			return stay(settledLoop);
		}
		case 'asks': {
			return {
				state: { ...state, pendingLoop: { press, asked: outcome.loop, answers } },
				commands: [{ type: 'ask-loop-target', loop: outcome.loop }],
				result: handled,
			};
		}
		case 'moved': {
			const target = view.slots[outcome.index] ?? null;
			const commands: Command<Item>[] =
				target === null
					? []
					: [
							{ type: 'scroll-into-view', item: target.item },
							{ type: 'focus-item', item: target.item },
						];
			return reported(state, highlighted(settledLoop, outcome.index), commands, {
				...handled,
				preventDefault: outcome.preventDefault,
			});
		}
	}
}

function loopResolved<Item>(state: State<Item>, index: number, context: BrnCompositeContext): Step<Item> {
	const pending = state.pendingLoop;
	if (pending === null) return stay(state);
	return keyPressed(state, pending.press, context, [...pending.answers, { loop: pending.asked, index }]);
}

function itemFocused<Item>(state: State<Item>, item: Item, context: BrnCompositeContext): State<Item> {
	const index = brnCompositeSlotOf(brnCompositeSlots(state.entries), item);
	if (context.disabled || index === BRN_COMPOSITE_NO_INDEX) return state;
	return state.kind === 'focused' && state.index === index ? state : { ...state, kind: 'focused', index };
}

function focusLeft<Item>(state: State<Item>): State<Item> {
	if (state.kind !== 'focused') return state;
	const next: State<Item> = { ...state, kind: 'pointed' };
	const view = brnCompositeViewOf(next);
	if (!brnCompositeBlocked(view, next.index)) return next;
	return { ...next, index: brnCompositeFallbackIndex(view, next.index) };
}

function itemPressed<Item>(state: State<Item>, item: Item, context: BrnCompositeContext): State<Item> {
	const slots = brnCompositeSlots(state.entries);
	const index = brnCompositeSlotOf(slots, item);
	if (context.disabled || index === BRN_COMPOSITE_NO_INDEX) return state;
	if (slots[index]?.inputs.disabled ?? false) return state;
	if (index === state.index && state.kind !== 'defaulted') return state;
	return { ...state, kind: 'pointed', index };
}

function itemHovered<Item>(state: State<Item>, item: Item, context: BrnCompositeContext): Step<Item> {
	const slots = brnCompositeSlots(state.entries);
	const index = brnCompositeSlotOf(slots, item);
	const entry = slots[index] ?? null;
	if (!context.highlightItemOnHover || context.disabled || entry === null || index === state.index) return stay(state);
	if (entry.inputs.disabled || entry.measure.nativeDisabled) return stay(state);
	return { state, commands: [{ type: 'focus-item', item }], result: UNHANDLED };
}

export function nextBrnCompositeState<Item, Field = never>(
	held: State<Item>,
	event: BrnCompositeEvent<Item, Field>,
	context: BrnCompositeContext,
): BrnCompositeStep<Item, Field> {
	if (held.kind === 'destroyed') return stay(held);
	const answering = event.type === 'loop-target-resolved' || held.pendingLoop === null;
	const state: State<Item> = answering ? held : { ...held, pendingLoop: null };
	switch (event.type) {
		case 'destroyed': {
			return stay({ ...state, kind: 'destroyed', entries: [], pendingLoop: null });
		}
		case 'item-added': {
			return reported(state, brnCompositeAdded(state, event.item, event.inputs));
		}
		case 'item-removed': {
			const next = brnCompositeRemoved(state, event.item);
			return event.rootConnected ? reported(state, next) : stay(next);
		}
		case 'item-input-changed': {
			return reported(state, brnCompositeChanged(state, event.item, event.inputs));
		}
		case 'items-observed': {
			const next = brnCompositeObserved(state, event.observed, event.rootVisible);
			return reported(state, next, brnCompositeFirstLook(state, next));
		}
		case 'disabled-indices-input-changed': {
			return reported(state, brnCompositeIndicesChanged(state, event.indices));
		}
		case 'highlight-input-changed': {
			return event.index === state.index || event.index < 0 ? stay(state) : stay(highlighted(state, event.index));
		}
		case 'highlight-requested': {
			return event.index === state.index || event.index < 0
				? stay(state)
				: reported(state, highlighted(state, event.index));
		}
		case 'tab-stop-sync-requested': {
			return reported(state, brnCompositeSynced(state));
		}
		case 'key-pressed': {
			return keyPressed(state, event, context, []);
		}
		case 'loop-target-resolved': {
			return loopResolved(state, event.index, context);
		}
		case 'item-focused': {
			return reported(state, itemFocused(state, event.item, context));
		}
		case 'field-focused': {
			return { state, commands: [{ type: 'select-field-text', field: event.field }], result: UNHANDLED };
		}
		case 'focus-left': {
			return reported(state, focusLeft(state));
		}
		case 'item-pressed': {
			return reported(state, itemPressed(state, event.item, context));
		}
		case 'item-hovered': {
			return itemHovered(state, event.item, context);
		}
	}
}

import {
	brnAccordionAllRequested,
	brnAccordionKept,
	brnAccordionMoved,
	brnAccordionSettled,
	brnAccordionValueAnnounced,
	brnAccordionValueCancelled,
} from './brn-accordion-changes';
import {
	brnAccordionEntryStepped,
	brnAccordionItemAttached,
	brnAccordionItemDetached,
	brnAccordionItemInputChanged,
	brnAccordionItemOpenedInputChanged,
	brnAccordionItemOpenRequested,
	brnAccordionItemsOrdered,
	brnAccordionLazyAttached,
	brnAccordionLazyDetached,
	brnAccordionLazyRendered,
	brnAccordionTriggerAttached,
	brnAccordionTriggerDetached,
	brnAccordionTriggerInputChanged,
} from './brn-accordion-entries';
import { brnAccordionKeyPressed } from './brn-accordion-keys';
import type {
	BrnAccordionCommand,
	BrnAccordionContext,
	BrnAccordionEvent,
	BrnAccordionLive,
	BrnAccordionPanels,
	BrnAccordionRefs,
	BrnAccordionState,
	BrnAccordionStep,
} from './brn-accordion-model';
import { brnAccordionPanelStepped } from './brn-accordion-panels';
import {
	brnAccordionPanelAttached,
	brnAccordionPanelDetached,
	brnAccordionPanelInputChanged,
	brnAccordionPresenceAttached,
	brnAccordionPresenceDetached,
	brnAccordionPresenceInputChanged,
} from './brn-accordion-parts';

function defaulted<R extends BrnAccordionRefs>(
	state: BrnAccordionLive<R>,
	hiddenUntilFound: boolean,
	keepMounted: boolean | null,
): { readonly state: BrnAccordionLive<R>; readonly commands: readonly BrnAccordionCommand<R>[] } {
	const ignored = hiddenUntilFound && keepMounted === false;
	const repeated = state.hiddenUntilFound && state.keepMounted === false;
	return {
		state:
			state.hiddenUntilFound === hiddenUntilFound && state.keepMounted === keepMounted
				? state
				: { ...state, hiddenUntilFound, keepMounted },
		commands: ignored && !repeated ? [{ type: 'warn-root-kept-mounted' }] : [],
	};
}

function stepped<R extends BrnAccordionRefs>(
	state: BrnAccordionState<R>,
	event: BrnAccordionEvent<R>,
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): BrnAccordionStep<R> {
	if (state.kind === 'destroyed') return { state, commands: [] };
	switch (event.type) {
		case 'initialized': {
			const defaults = defaulted(state, event.hiddenUntilFound, event.keepMounted);
			const settled = brnAccordionSettled({ ...defaults.state, value: event.value }, 'initial', context, panels);
			return { state: settled.state, commands: [...defaults.commands, ...settled.commands] };
		}
		case 'value-input-changed': {
			return event.value === undefined
				? brnAccordionKept(state)
				: brnAccordionMoved(state, event.value, context, panels);
		}
		case 'defaults-input-changed': {
			const defaults = defaulted(state, event.hiddenUntilFound, event.keepMounted);
			const moved = brnAccordionMoved(defaults.state, state.value, context, panels);
			return { state: moved.state, commands: [...defaults.commands, ...moved.commands] };
		}
		case 'item-attached': {
			return brnAccordionItemAttached(state, event.item, event.value, event.disabled, event.opened, context, panels);
		}
		case 'item-input-changed': {
			return brnAccordionItemInputChanged(state, event.item, event.value, event.disabled, context, panels);
		}
		case 'item-opened-input-changed': {
			return brnAccordionItemOpenedInputChanged(state, event.item, event.opened, context, panels);
		}
		case 'item-detached': {
			return brnAccordionItemDetached(state, event.item);
		}
		case 'items-ordered': {
			return brnAccordionItemsOrdered(state, event.items);
		}
		case 'trigger-attached': {
			return brnAccordionTriggerAttached(state, event.item, event.trigger, event.id, event.disabled);
		}
		case 'trigger-input-changed': {
			return brnAccordionTriggerInputChanged(state, event.item, event.trigger, event.id, event.disabled);
		}
		case 'trigger-detached': {
			return brnAccordionTriggerDetached(state, event.item, event.trigger);
		}
		case 'trigger-key-pressed': {
			return brnAccordionKeyPressed(state, event, context);
		}
		case 'panel-attached': {
			return brnAccordionEntryStepped(state, event.item, context, panels, (entry, around) =>
				brnAccordionPanelAttached(entry, event.panel, event.id, event.hiddenUntilFound, around),
			);
		}
		case 'panel-input-changed': {
			return brnAccordionEntryStepped(state, event.item, context, panels, (entry, around) =>
				brnAccordionPanelInputChanged(entry, event.panel, event.id, event.hiddenUntilFound, around),
			);
		}
		case 'panel-detached': {
			return brnAccordionEntryStepped(state, event.item, context, panels, (entry, around) =>
				brnAccordionPanelDetached(entry, event.panel, around),
			);
		}
		case 'presence-attached': {
			return brnAccordionEntryStepped(state, event.item, context, panels, (entry, around) =>
				brnAccordionPresenceAttached(entry, event.presence, event.keepMounted, around),
			);
		}
		case 'presence-input-changed': {
			return brnAccordionEntryStepped(state, event.item, context, panels, (entry, around) =>
				brnAccordionPresenceInputChanged(entry, event.presence, event.keepMounted, around),
			);
		}
		case 'presence-detached': {
			return brnAccordionEntryStepped(state, event.item, context, panels, (entry, around) =>
				brnAccordionPresenceDetached(entry, event.presence, around),
			);
		}
		case 'lazy-attached': {
			return brnAccordionLazyAttached(state, event.item, event.lazy);
		}
		case 'lazy-detached': {
			return brnAccordionLazyDetached(state, event.item, event.lazy);
		}
		case 'panel-event': {
			return brnAccordionEntryStepped(state, event.item, context, panels, (entry, around) =>
				brnAccordionPanelStepped(entry, event.event, around),
			);
		}
		case 'item-open-requested': {
			return brnAccordionItemOpenRequested(state, event.item, event.open, context, panels);
		}
		case 'all-open-requested': {
			return brnAccordionAllRequested(state, event.open, context);
		}
		case 'value-change-cancelled': {
			return brnAccordionValueCancelled(state, event.proposal);
		}
		case 'value-change-announced': {
			return brnAccordionValueAnnounced(state, event.proposal, context, panels);
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [] };
		}
	}
}

export function nextBrnAccordionState<R extends BrnAccordionRefs>(
	state: BrnAccordionState<R>,
	event: BrnAccordionEvent<R>,
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): BrnAccordionStep<R> {
	return brnAccordionLazyRendered(stepped(state, event, context, panels));
}

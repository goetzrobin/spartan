import { brnMenuHighlightReason } from './brn-menu-highlight';
import type { BrnMenuCommand, BrnMenuEvent, BrnMenuFocusRequest, BrnMenuLive, BrnMenuStep } from './brn-menu-model';

type FocusCommand<Item> = Extract<BrnMenuCommand<Item>, { type: 'focus-item' | 'focus-popup' }>;

function commandRequest<Item>(
	command: FocusCommand<Item>,
	event: BrnMenuEvent<Item>,
	highlighted: Item | null,
): BrnMenuFocusRequest<Item> | null {
	const reason = brnMenuHighlightReason(null, event);
	const item = command.type === 'focus-item' ? command.item : null;
	return reason === 'none' || item === highlighted ? null : { item, reason };
}

function requestAfter<Item>(
	focusing: BrnMenuFocusRequest<Item> | null,
	event: BrnMenuEvent<Item>,
	step: BrnMenuStep<Item>,
	highlighted: { readonly before: Item | null; readonly after: Item | null },
): BrnMenuFocusRequest<Item> | null {
	const command = step.commands.find(
		(candidate): candidate is FocusCommand<Item> => candidate.type === 'focus-item' || candidate.type === 'focus-popup',
	);
	if (command !== undefined)
		return step.state.kind === 'idle' ? null : commandRequest(command, event, highlighted.after);
	switch (event.type) {
		case 'item-blurred': {
			return focusing?.item === null || focusing?.item === event.item ? null : focusing;
		}
		case 'item-unregistered': {
			const popupLost = focusing?.item === null && highlighted.before === event.item;
			return popupLost || focusing?.item === event.item ? null : focusing;
		}
		case 'pointer-left-item': {
			return focusing?.reason === 'pointer' && focusing.item === event.item ? null : focusing;
		}
		case 'popup-pointer-left': {
			return focusing?.reason === 'pointer' ? null : focusing;
		}
		case 'item-registered':
		case 'key-moved':
		case 'typed':
		case 'opening':
		case 'popup-mounted':
		case 'rendered':
		case 'item-focused':
		case 'trigger-pointer-left':
		case 'pointer-entered':
		case 'pointer-moved':
		case 'popup-pointer-moved':
		case 'submenu-pointer-entered':
		case 'rest-elapsed':
		case 'idle-elapsed':
		case 'popup-unmounted':
		case 'closed':
		case 'destroyed': {
			return focusing;
		}
	}
}

/**
 * Records, after a step, the focus request it leaves and, when it changed the highlighted item, why:
 * the reason belongs to the event that moved the highlight, not to the send that was outermost.
 *
 * A step that sends a focus command asks for that focus, with the reason of its event, unless the
 * event has none or the target has the highlight already (no focus or blur would answer). The request
 * ends when the item it names blurs or goes away, a popup request when any item blurs or the
 * highlighted item goes away, and a pointer request when the pointer leaves that item or the popup.
 * A closed menu asks for none. The steps end it on any item's focus, on a pointer move that asks for
 * no focus, and on open and close.
 */
export function brnMenuFocusRecorded<Item>(
	before: BrnMenuLive<Item>,
	event: BrnMenuEvent<Item>,
	step: BrnMenuStep<Item>,
): BrnMenuStep<Item> {
	const state = step.state;
	if (state.kind === 'destroyed') return step;
	const highlighted = { before: before.highlighted, after: state.highlighted };
	const focusing = requestAfter(state.focusing, event, step, highlighted);
	const moved = state.highlighted !== before.highlighted;
	const highlightReason = moved ? brnMenuHighlightReason(before.focusing, event) : state.highlightReason;
	if (focusing === state.focusing && highlightReason === state.highlightReason) return step;
	return { ...step, state: { ...state, focusing, highlightReason } };
}

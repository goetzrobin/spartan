import type { BrnMenuFocusRequest, BrnMenuRovingFocus } from './brn-menu-focus-state';
import { brnMenuHighlightReason } from './brn-menu-highlight';
import type { BrnMenuEvent, BrnMenuFocusAsk, BrnMenuStep, BrnMenuStepped } from './brn-menu-model';

function askedRequest<Item>(ask: BrnMenuFocusAsk<Item>, highlighted: Item | null): BrnMenuFocusRequest<Item> | null {
	const item = ask.command.type === 'focus-item' ? ask.command.item : null;
	return ask.reason === 'none' || item === highlighted ? null : { item, reason: ask.reason };
}

function requestAfter<Item, Input>(
	focusing: BrnMenuFocusRequest<Item> | null,
	event: BrnMenuEvent<Item, Input>,
	step: BrnMenuStepped<Item, Input>,
	highlighted: { readonly before: Item | null; readonly after: Item | null },
): BrnMenuFocusRequest<Item> | null {
	if (step.focus !== null) return step.state.kind === 'idle' ? null : askedRequest(step.focus, highlighted.after);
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
		case 'submenu-key-closed':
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
		case 'submenu-activated':
		case 'submenu-entered':
		case 'submenu-left':
		case 'submenu-opened':
		case 'submenu-hidden':
		case 'submenu-closed':
		case 'focused-submenu-trigger-pointed':
		case 'rest-elapsed':
		case 'idle-elapsed':
		case 'popup-unmounted':
		case 'opened':
		case 'hidden':
		case 'filter':
		case 'input-rendered':
		case 'input-removed':
		case 'focus-off-input':
		case 'input-key-pressed':
		case 'input-focus-returned':
		case 'input-return-rendered':
		case 'input-focused':
		case 'item-hidden':
		case 'auto-highlight-changed':
		case 'items-changed':
		case 'content-mutated':
		case 'items-settled':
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
 * A step asks for at most one focus, with its reason; the focus becomes the first command, and the
 * request, unless the reason is none, the menu is closed, or the target has the highlight already
 * (no focus or blur would answer). The request
 * ends when the item it names blurs or goes away, a popup request when any item blurs or the
 * highlighted item goes away, and a pointer request when the pointer leaves that item or the popup.
 * A closed menu asks for none. The steps end it on any item's focus, on a pointer move that asks for
 * no focus, and on open and close.
 */
export function brnMenuFocusRecorded<Item, Input>(
	before: BrnMenuRovingFocus<Item>,
	event: BrnMenuEvent<Item, Input>,
	step: BrnMenuStepped<Item, Input>,
): BrnMenuStep<Item, Input> {
	const commands = step.focus === null ? step.commands : [step.focus.command, ...step.commands];
	const state = step.state;
	if (state.kind === 'destroyed' || state.focus.kind === 'virtual') return { state, commands, result: step.result };
	const focus = state.focus;
	const highlighted = { before: before.highlighted, after: focus.highlighted };
	const focusing = requestAfter(focus.focusing, event, step, highlighted);
	const moved = focus.highlighted !== before.highlighted;
	const highlightReason = moved ? brnMenuHighlightReason(before.focusing, event) : focus.highlightReason;
	const unchanged = focusing === focus.focusing && highlightReason === focus.highlightReason;
	return {
		state: unchanged ? state : { ...state, focus: { ...focus, focusing, highlightReason } },
		commands,
		result: step.result,
	};
}

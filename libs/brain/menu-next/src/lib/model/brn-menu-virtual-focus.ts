import type { BrnMenuStep, BrnMenuStepped, BrnMenuVirtualHighlight } from './brn-menu-model';
import { BRN_MENU_HIGHLIGHT } from './brn-menu-model';

function highlightAsked<Item>(step: BrnMenuStepped<Item>): readonly BrnMenuVirtualHighlight<Item>[] {
	if (step.focus === null) return [];
	const { command, reason } = step.focus;
	switch (command.type) {
		case 'focus-item': {
			return [{ type: 'highlight-item', item: command.item, reason }];
		}
		case 'focus-popup': {
			return [];
		}
	}
}

export function brnMenuFocusVirtual<Item>(step: BrnMenuStepped<Item>): BrnMenuStep<Item> {
	const commands = [...highlightAsked(step), ...step.commands];
	const result = step.result.pointer === 'focus' ? BRN_MENU_HIGHLIGHT : step.result;
	const state = step.state;
	const waits = state.kind !== 'destroyed' && state.focusing !== null;
	return { state: waits ? { ...state, focusing: null } : state, commands, result };
}

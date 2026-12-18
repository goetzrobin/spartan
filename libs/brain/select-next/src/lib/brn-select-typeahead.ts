import { BRN_TYPEAHEAD_IDLE, brnIsTyping, brnTypeahead } from '@spartan-ng/brain/menu-next';
import type { BrnSelectTypeahead } from './model/brn-select-model';

export const BRN_SELECT_TYPEAHEAD_RESET_MS = 750;

export const BRN_SELECT_TYPEAHEAD: BrnSelectTypeahead = {
	idle: BRN_TYPEAHEAD_IDLE,
	step: (previous, key, at, labels, active) =>
		brnTypeahead(previous, key, at, labels, active, BRN_SELECT_TYPEAHEAD_RESET_MS),
	typing: (session, at) => brnIsTyping(session, at, BRN_SELECT_TYPEAHEAD_RESET_MS),
};

import type { BrnPopoverContext } from './brn-popover-model';

export function brnDefaultContext(controlled: boolean): BrnPopoverContext {
	return {
		controlled,
		triggerId: null,
		modal: false,
		closePart: false,
		keepMounted: false,
		scrollBehavior: 'reposition',
		disabledTriggers: new Set(),
		finalFocus: 'trigger',
	};
}

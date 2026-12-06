import type { BrnPopoverContext } from './brn-popover-model';

export function brnDefaultContext(controlled: boolean): BrnPopoverContext {
	return {
		controlled,
		triggerId: null,
		triggerRenamed: 'follow',
		modal: false,
		closePart: false,
		keepMounted: false,
		scrollBehavior: 'reposition',
		disabledTriggers: new Set(),
		finalFocus: 'trigger',
		closeOnEscape: true,
		closeOnOutsidePress: true,
		closeOnFocusOut: true,
		hoverReleasesProgramPin: false,
		groupWarm: false,
	};
}

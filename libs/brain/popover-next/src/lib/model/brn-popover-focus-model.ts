import type { BrnFocusable, BrnInputSource, BrnTriggerId } from './brn-popover-model';

type BrnPopupFocus = 'popup-initial' | 'popup-first' | 'popup-last';

type BrnTriggerFocus = 'trigger' | 'after-trigger' | 'before-trigger';

export type BrnFocusTarget = BrnPopupFocus | BrnTriggerFocus | 'before-open';

export type BrnFocusWhen = 'always' | 'lost';

export interface BrnTargetFocus {
	target: BrnFocusTarget;
	when: BrnFocusWhen;
	trigger: BrnTriggerId | null;
	source: BrnInputSource | null;
}

export interface BrnPressedControlFocus {
	target: 'pressed-control';
	control: BrnFocusable;
}

export type BrnCloseFocus = BrnFocusTarget | BrnPressedControlFocus | 'final' | null;

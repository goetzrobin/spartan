import type { BrnInputSource, BrnTriggerId } from './brn-popover-model';

export interface BrnFocusable {
	focus(): void;
}

export type BrnPopupFocus = 'popup-initial' | 'popup-first' | 'popup-last';

type BrnTriggerFocus = 'trigger' | 'after-trigger' | 'before-trigger';

export type BrnFocusTarget = BrnPopupFocus | BrnTriggerFocus | 'before-open';

export type BrnFocusWhen = 'always' | 'lost';

export interface BrnTargetFocus {
	target: BrnFocusTarget;
	when: BrnFocusWhen;
	trigger: BrnTriggerId | null;
	source: BrnInputSource | null;
}

export type BrnPressedControl = { kind: 'control'; element: BrnFocusable } | { kind: 'none' };

export interface BrnPressedControlFocus {
	target: 'pressed-control';
	control: BrnFocusable;
}

export type BrnCloseFocus = BrnFocusTarget | BrnPressedControlFocus | 'final' | null;

import type { BrnInputSource, BrnTriggerId } from './brn-popover-model';

export interface BrnFocusable {
	focus(): void;
}

export type BrnPopupFocus = 'popup' | 'popup-initial' | 'popup-first' | 'popup-last';

export type BrnReturnFocus = 'trigger' | 'before-open';

export type BrnBesideFocus = 'after-trigger' | 'before-trigger';

export type BrnFocusTarget = BrnPopupFocus | BrnReturnFocus | BrnBesideFocus;

export type BrnFocusGuard = 'before-trigger' | 'after-trigger' | 'before-popup' | 'after-popup';

export type BrnTabbingOut = 'no' | 'yes';

export type BrnFinalFocusWhen = 'always' | 'lost';

export type BrnFocusWhen = BrnFinalFocusWhen | 'lost-in-family' | 'next-frame-if-lost' | 'next-frame-if-dropped';

export type BrnFocusRing = 'shown' | 'browser';

export interface BrnFocusMove {
	when: Exclude<BrnFocusWhen, 'next-frame-if-lost'>;
	trigger: BrnTriggerId | null;
	source: BrnInputSource | null;
}

export type BrnReturnMove = Omit<BrnFocusMove, 'when'> & {
	when: BrnFocusWhen;
	target: BrnReturnFocus;
	ring: BrnFocusRing;
};

export type BrnTargetFocus = (BrnFocusMove & { target: BrnPopupFocus | BrnBesideFocus }) | BrnReturnMove;

export function brnTargetFocus(target: BrnFocusTarget, move: BrnFocusMove, ring: BrnFocusRing): BrnTargetFocus {
	switch (target) {
		case 'trigger':
		case 'before-open': {
			return { ...move, target, ring };
		}
		case 'popup':
		case 'popup-initial':
		case 'popup-first':
		case 'popup-last':
		case 'after-trigger':
		case 'before-trigger': {
			return { ...move, target };
		}
	}
}

export type BrnPressedControl = { kind: 'control'; element: BrnFocusable } | { kind: 'none' };

export interface BrnPressedControlFocus {
	target: 'pressed-control';
	control: BrnFocusable;
}

export interface BrnBesideIfLost {
	target: BrnBesideFocus;
	when: 'lost-in-family';
}

export interface BrnRecoveredFocus {
	target: 'recovered';
	lastTabbable: BrnFocusable | null;
}

export interface BrnPopupFocusNow {
	target: 'popup-now';
}

export type BrnCloseFocus = BrnFocusTarget | BrnPressedControlFocus | BrnBesideIfLost | BrnFinalFocusMoment | null;

export type BrnFinalFocusMoment = 'final' | 'final-after-press';

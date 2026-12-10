import type { BrnTimeOutcomes } from '@spartan-ng/brain/core';
import type { BrnNavigationMenuPanelsCommand } from './brn-navigation-menu-panels';
import type { BrnNavigationMenuEvent } from './brn-navigation-menu-state';

export type BrnNavigationMenuFrameToken<P> =
	| { readonly type: 'first-frame-painted'; readonly change: number }
	| { readonly type: 'leave-painted'; readonly panel: P; readonly change: number };

export type BrnNavigationMenuDelayToken =
	| { readonly type: 'mount-settled'; readonly step: number }
	| { readonly type: 'resize-settled'; readonly step: number };

export interface BrnNavigationMenuLeaveAnimationsToken {
	readonly type: 'leave-animations';
	readonly change: number;
}

export type BrnNavigationMenuWaitEnd<P> =
	| {
			readonly command: 'after-frame';
			readonly token: BrnNavigationMenuFrameToken<P>;
			readonly outcome: BrnTimeOutcomes['after-frame'];
	  }
	| {
			readonly command: 'after-delay';
			readonly token: BrnNavigationMenuDelayToken;
			readonly outcome: BrnTimeOutcomes['after-delay'];
	  }
	| {
			readonly command: 'after-animations';
			readonly token: BrnNavigationMenuLeaveAnimationsToken;
			readonly outcome: BrnTimeOutcomes['after-animations'];
	  };

export type BrnNavigationMenuWaitNext<P> =
	BrnNavigationMenuEvent<P> | Extract<BrnNavigationMenuPanelsCommand<P>, { readonly type: 'await-leave-animations' }>;

function brnNavigationMenuFramePainted<P>(token: BrnNavigationMenuFrameToken<P>): BrnNavigationMenuWaitNext<P> {
	switch (token.type) {
		case 'first-frame-painted': {
			return token;
		}
		case 'leave-painted': {
			return { type: 'await-leave-animations', panel: token.panel, change: token.change };
		}
	}
}

function brnNavigationMenuFrameEnded<P>(
	token: BrnNavigationMenuFrameToken<P>,
	outcome: BrnTimeOutcomes['after-frame'],
): BrnNavigationMenuWaitNext<P> {
	switch (outcome) {
		case 'completed':
		case 'refused': {
			return brnNavigationMenuFramePainted(token);
		}
	}
}

function brnNavigationMenuLeaveEnded<P>(
	token: BrnNavigationMenuLeaveAnimationsToken,
	outcome: BrnTimeOutcomes['after-animations'],
): BrnNavigationMenuWaitNext<P> {
	switch (outcome) {
		case 'completed': {
			return { type: 'leave-finished', change: token.change };
		}
		case 'interrupted': {
			return { type: 'leave-interrupted', change: token.change };
		}
	}
}

export function brnNavigationMenuWaitEnded<P>(ended: BrnNavigationMenuWaitEnd<P>): BrnNavigationMenuWaitNext<P> {
	switch (ended.command) {
		case 'after-frame': {
			return brnNavigationMenuFrameEnded(ended.token, ended.outcome);
		}
		case 'after-delay': {
			return ended.token;
		}
		case 'after-animations': {
			return brnNavigationMenuLeaveEnded(ended.token, ended.outcome);
		}
	}
}

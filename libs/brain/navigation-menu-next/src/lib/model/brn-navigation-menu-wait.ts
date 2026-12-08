import type { BrnTimeOutcome } from '@spartan-ng/brain/popover-next';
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
			readonly outcome: 'completed';
	  }
	| { readonly command: 'after-delay'; readonly token: BrnNavigationMenuDelayToken; readonly outcome: 'completed' }
	| {
			readonly command: 'after-animations';
			readonly token: BrnNavigationMenuLeaveAnimationsToken;
			readonly outcome: BrnTimeOutcome;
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

export function brnNavigationMenuWaitEnded<P>(ended: BrnNavigationMenuWaitEnd<P>): BrnNavigationMenuWaitNext<P> {
	switch (ended.command) {
		case 'after-frame': {
			return brnNavigationMenuFramePainted(ended.token);
		}
		case 'after-delay': {
			return ended.token;
		}
		case 'after-animations': {
			const type = ended.outcome === 'completed' ? 'leave-finished' : 'leave-interrupted';
			return { type, change: ended.token.change };
		}
	}
}

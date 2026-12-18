import { type BrnProgram, brnProgram } from '@spartan-ng/brain/core';
import type { BrnNavigationMenuItemRef } from './brn-navigation-menu-refs';
import {
	type BrnNavigationMenuCommand,
	type BrnNavigationMenuEvent,
	type BrnNavigationMenuState,
	nextBrnNavigationMenu,
} from './model/brn-navigation-menu-state';

type BrnRef = BrnNavigationMenuItemRef;

export function brnNavigationMenuProgram(
	initial: BrnNavigationMenuState<BrnRef>,
	controlled: () => boolean,
	run: (command: BrnNavigationMenuCommand<BrnRef>) => void,
): BrnProgram<BrnNavigationMenuState<BrnRef>, BrnNavigationMenuEvent<BrnRef>, null> {
	return brnProgram({
		initial,
		update: (state: BrnNavigationMenuState<BrnRef>, event: BrnNavigationMenuEvent<BrnRef>) => ({
			...nextBrnNavigationMenu(state, event, { controlled: controlled() }),
			result: null,
		}),
		run,
	});
}

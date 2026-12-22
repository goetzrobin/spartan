import { type Injector, afterNextRender } from '@angular/core';
import { type BrnProgram, brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_NO_MENU_LIST,
	type BrnMenuListCommand,
	type BrnMenuListEvent,
	type BrnMenuListState,
	nextBrnMenuListState,
} from './model/brn-menu-list-model';

const SECOND_LIST =
	'BrnMenu: a popup can hold only one brnMenuList. ' +
	'The list takes the menu role from the popup, and the trigger names it as the menu it controls. ' +
	'Fix: keep one `brnMenuList` in the popup and put all items in it.';

export type BrnMenuListProgram<List> = BrnProgram<BrnMenuListState<List>, BrnMenuListEvent<List>, null>;

export function brnMenuListProgram<List>(injector: Injector): BrnMenuListProgram<List> {
	const run = (command: BrnMenuListCommand): void => {
		switch (command.type) {
			case 'await-render': {
				afterNextRender(
					{
						read: () => {
							program.send({ type: 'render-settled' });
						},
					},
					{ injector },
				);
				return;
			}
			case 'report-second-list': {
				throw new Error(SECOND_LIST);
			}
		}
	};
	const program = brnProgram<BrnMenuListState<List>, BrnMenuListEvent<List>, BrnMenuListCommand, null>({
		initial: BRN_NO_MENU_LIST,
		update: nextBrnMenuListState,
		run,
	});
	return program;
}

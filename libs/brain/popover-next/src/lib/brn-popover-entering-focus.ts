import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverAfterRender } from './brn-popover-after-render';
import {
	type BrnEnteringFocusCommand,
	type BrnEnteringFocusEvent,
	type BrnEnteringFocusState,
	nextBrnEnteringFocus,
} from './model/brn-popover-entering-focus';

export class BrnPopoverEnteringFocus<Focus> {
	private readonly _program = brnProgram<
		BrnEnteringFocusState<Focus>,
		BrnEnteringFocusEvent<Focus>,
		BrnEnteringFocusCommand<Focus>,
		null
	>({
		initial: { waiting: [] },
		update: nextBrnEnteringFocus,
		run: (command) => {
			switch (command.type) {
				case 'await-render': {
					this._render.write(() => this._program.send({ type: 'popup-rendered', focus: command.focus }));
					return;
				}
				case 'move-focus': {
					this._move(command.focus);
					return;
				}
			}
		},
	});

	constructor(
		private readonly _render: BrnPopoverAfterRender,
		private readonly _move: (focus: Focus) => void,
	) {}

	public ask(focus: Focus): void {
		this._program.send({ type: 'focus-asked', focus });
	}

	public popupClosed(): void {
		this._program.send({ type: 'popup-closed' });
	}
}

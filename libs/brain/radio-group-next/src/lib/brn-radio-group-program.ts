import { DestroyRef, DOCUMENT, inject, Injectable, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { BRN_FORM_CONTROL } from '@spartan-ng/brain/form-control-next';
import type { BrnRadioGroupProgramCommand, BrnRadioGroupProgramEvent } from './brn-radio-group-token';
import {
	BRN_RADIO_GROUP_INITIAL,
	type BrnRadioGroupResult,
	type BrnRadioGroupState,
} from './model/brn-radio-group-model';
import { nextBrnRadioGroupState } from './model/brn-radio-group-steps';

@Injectable()
export class BrnRadioGroupProgram {
	private readonly _control = inject(BRN_FORM_CONTROL);
	private readonly _document = inject(DOCUMENT);
	private readonly _program = brnProgram<
		BrnRadioGroupState,
		BrnRadioGroupProgramEvent,
		BrnRadioGroupProgramCommand,
		BrnRadioGroupResult
	>({
		initial: BRN_RADIO_GROUP_INITIAL,
		update: nextBrnRadioGroupState,
		run: (command) => {
			this._run(command);
		},
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._program.send({ type: 'destroyed' }));

	public readonly state = this._program.state;
	public readonly send = this._program.send;

	private _run(command: BrnRadioGroupProgramCommand): void {
		switch (command.type) {
			case 'propose-change': {
				this._control.propose(command.value, command.cause);
				return;
			}
			case 'release-focus': {
				this._control.releaseFocus();
				return;
			}
			case 'focus-radio': {
				this._document.getElementById(untracked(() => command.radio.buttonId()))?.focus();
				return;
			}
		}
	}
}

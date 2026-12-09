import { DestroyRef, DOCUMENT, inject, Injectable, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { BRN_FORM_CONTROL } from '@spartan-ng/brain/form-control-next';
import type { BrnRadioGroupProgramCommand, BrnRadioGroupProgramEvent, BrnRadioTarget } from './brn-radio-group-token';
import {
	brnInitialRadioGroupState,
	type BrnRadioGroupResult,
	type BrnRadioGroupState,
} from './model/brn-radio-group-model';
import { nextBrnRadioGroupState } from './model/brn-radio-group-steps';

@Injectable()
export class BrnRadioGroupProgram {
	private readonly _control = inject(BRN_FORM_CONTROL);
	private readonly _document = inject(DOCUMENT);
	private readonly _program = brnProgram<
		BrnRadioGroupState<BrnRadioTarget>,
		BrnRadioGroupProgramEvent,
		BrnRadioGroupProgramCommand,
		BrnRadioGroupResult
	>({
		initial: brnInitialRadioGroupState<BrnRadioTarget>(),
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
			case 'report-focus-lost': {
				this._control.focusLost();
				return;
			}
			case 'focus-radio': {
				this._document.getElementById(untracked(() => command.radio.buttonId()))?.focus();
				return;
			}
		}
	}
}

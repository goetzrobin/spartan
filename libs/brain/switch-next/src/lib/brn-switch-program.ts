import { DestroyRef, DOCUMENT, inject, Injectable, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { BRN_FORM_CONTROL, type BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { BRN_SWITCH_CONFIG } from './brn-switch-token';
import {
	brnInitialSwitchState,
	type BrnSwitchCommand,
	type BrnSwitchEvent,
	type BrnSwitchResult,
	type BrnSwitchState,
} from './model/brn-switch-model';
import { nextBrnSwitchState } from './model/brn-switch-steps';

@Injectable()
export class BrnSwitchProgram {
	private readonly _control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<boolean>;
	private readonly _document = inject(DOCUMENT);
	private readonly _program = brnProgram<
		BrnSwitchState,
		BrnSwitchEvent<Event>,
		BrnSwitchCommand<Event>,
		BrnSwitchResult
	>({
		initial: brnInitialSwitchState(inject(BRN_SWITCH_CONFIG).toggleOnEnter),
		update: (state, event) => nextBrnSwitchState(state, event, { checked: untracked(() => this._control.value()) }),
		run: (command) => {
			this._run(command);
		},
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._program.send({ type: 'destroyed' }));

	public readonly state = this._program.state;
	public readonly send = this._program.send;

	private _run(command: BrnSwitchCommand<Event>): void {
		switch (command.type) {
			case 'propose-change': {
				this._control.propose(command.checked, command.cause);
				return;
			}
			case 'focus-button': {
				this._document.getElementById(untracked(() => this._control.controlId()))?.focus();
				return;
			}
		}
	}
}

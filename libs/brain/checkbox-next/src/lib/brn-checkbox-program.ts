import { DestroyRef, DOCUMENT, inject, Injectable, Injector, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { BRN_FORM_CONTROL, type BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { brnSubmitCheckboxForm } from './brn-checkbox-dom';
import { BRN_CHECKBOX } from './brn-checkbox-token';
import {
	BRN_INITIAL_CHECKBOX_STATE,
	type BrnCheckboxCommand,
	type BrnCheckboxEvent,
	type BrnCheckboxResult,
	type BrnCheckboxState,
} from './model/brn-checkbox-model';
import { nextBrnCheckboxState } from './model/brn-checkbox-steps';

@Injectable()
export class BrnCheckboxProgram {
	private readonly _control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<boolean>;
	private readonly _document = inject(DOCUMENT);
	private readonly _injector = inject(Injector);
	private readonly _program = brnProgram<
		BrnCheckboxState,
		BrnCheckboxEvent<Event>,
		BrnCheckboxCommand<Event>,
		BrnCheckboxResult
	>({
		initial: BRN_INITIAL_CHECKBOX_STATE,
		update: (state, event) => nextBrnCheckboxState(state, event, { checked: untracked(() => this._control.value()) }),
		run: (command) => {
			this._run(command);
		},
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._program.send({ type: 'destroyed' }));

	public readonly state = this._program.state;
	public readonly send = this._program.send;

	private _run(command: BrnCheckboxCommand<Event>): void {
		switch (command.type) {
			case 'propose-change': {
				this._control.propose(command.checked, command.cause);
				return;
			}
			case 'focus-button': {
				this._document.getElementById(untracked(() => this._control.controlId()))?.focus();
				return;
			}
			case 'submit-form': {
				brnSubmitCheckboxForm(this._injector.get(BRN_CHECKBOX).element);
				return;
			}
		}
	}
}

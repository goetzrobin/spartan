import { computed, DestroyRef, DOCUMENT, inject, Injectable, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlGovernor,
	type BrnFormControlSettle,
} from '@spartan-ng/brain/form-control-next';
import type { BrnRadioGroupProgramCommand, BrnRadioGroupProgramEvent, BrnRadioTarget } from './brn-radio-group-token';
import {
	brnInitialRadioGroupState,
	type BrnRadioGroupResult,
	type BrnRadioGroupState,
} from './model/brn-radio-group-model';
import { nextBrnRadioGroupState } from './model/brn-radio-group-steps';

@Injectable()
export class BrnRadioGroupProgram implements BrnFormControlGovernor<unknown> {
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

	public readonly governance = computed(() => BRN_FORM_CONTROL_OWN);
	public readonly state = this._program.state;
	public readonly send = this._program.send;

	public propose(_value: unknown, _cause: Event | null, settle: BrnFormControlSettle): void {
		settle(false);
	}

	public valueChanged(): void {
		this._program.send({ type: 'display-changed' });
	}

	public disabledChanged(): void {
		this._program.send({ type: 'display-changed' });
	}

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
			case 'notify-radios': {
				for (const radio of command.radios) radio.displayChanged();
				return;
			}
			case 'focus-radio': {
				this._document.getElementById(untracked(() => command.radio.buttonId()))?.focus();
				return;
			}
		}
	}
}

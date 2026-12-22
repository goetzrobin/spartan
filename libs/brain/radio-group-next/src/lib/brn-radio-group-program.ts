import { computed, DestroyRef, DOCUMENT, inject, Injectable, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	type BrnFormControlMemberInput,
	type BrnFormControlMembers,
	type BrnFormControlSettle,
} from '@spartan-ng/brain/form-control-next';
import type { BrnRadioGroupProgramCommand, BrnRadioGroupProgramEvent, BrnRadioTarget } from './brn-radio-group-token';
import {
	brnInitialRadioGroupState,
	type BrnRadioGroupResult,
	type BrnRadioGroupState,
} from './model/brn-radio-group-model';
import { nextBrnRadioGroupState } from './model/brn-radio-group-steps';
import { brnRadioGroupFocusRadio } from './model/brn-radio-views';

function radiosOf(state: BrnRadioGroupState<BrnRadioTarget>): readonly BrnRadioTarget[] {
	switch (state.kind) {
		case 'resting':
		case 'navigating': {
			return state.radios;
		}
		case 'destroyed': {
			return [];
		}
	}
}

@Injectable()
export class BrnRadioGroupProgram implements BrnFormControlGovernor<unknown>, BrnFormControlMembers {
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

	public memberInputs(): readonly BrnFormControlMemberInput[] {
		return radiosOf(untracked(this.state)).flatMap((radio) => radio.memberInput() ?? []);
	}

	public formValue(): unknown {
		return untracked(() => this._control.value());
	}

	public focusTarget(): HTMLElement | null {
		const radio = brnRadioGroupFocusRadio(
			radiosOf(untracked(this.state)).map((candidate) => ({
				radio: candidate,
				checked: untracked(candidate.checked),
				disabled: untracked(candidate.disabled),
			})),
		);
		return radio === null ? null : this._document.getElementById(untracked(radio.buttonId));
	}

	public propose(
		_value: unknown,
		_reason: BrnFormControlChangeReason,
		_cause: Event,
		settle: BrnFormControlSettle,
	): void {
		settle('refused');
	}

	public valueChanged(): void {
		this._program.send({ type: 'display-changed' });
	}

	public formWritten(): undefined {
		return undefined;
	}

	public disabledChanged(): void {
		this._program.send({ type: 'display-changed' });
	}

	private _run(command: BrnRadioGroupProgramCommand): void {
		switch (command.type) {
			case 'propose-change': {
				this._control.propose(command.value, 'none', command.cause);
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

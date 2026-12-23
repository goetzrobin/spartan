import { afterNextRender, computed, DestroyRef, inject, Injectable, Injector, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { brnFieldEligible } from '@spartan-ng/brain/field-next';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_OWN,
	brnFormControlMemberTarget,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	type BrnFormControlMemberInput,
	type BrnFormControlMembers,
	type BrnFormControlRef,
	type BrnFormControlSettle,
} from '@spartan-ng/brain/form-control-next';
import { BRN_CHECKBOX_GROUP, type BrnCheckboxGroupMessage, type BrnCheckboxMemberRef } from './brn-checkbox-token';
import {
	brnInitialCheckboxGroupState,
	type BrnCheckboxGroupCommand,
	type BrnCheckboxGroupMemberFacts,
	type BrnCheckboxGroupState,
} from './model/brn-checkbox-group-model';
import { nextBrnCheckboxGroupState } from './model/brn-checkbox-group-steps';
import { brnCheckboxGroupMembers } from './model/brn-checkbox-group-views';

const NO_VALUES: readonly string[] = [];

function factsOf(member: BrnCheckboxMemberRef): BrnCheckboxGroupMemberFacts {
	return {
		value: member.groupValue(),
		child: member.role().kind === 'child',
		disabled: member.memberDisabled(),
		id: member.memberId(),
	};
}

@Injectable()
export class BrnCheckboxGroupProgram implements BrnFormControlGovernor<readonly string[]>, BrnFormControlMembers {
	private readonly _injector = inject(Injector);
	private readonly _control = computed(
		() => this._injector.get(BRN_FORM_CONTROL) as BrnFormControlRef<readonly string[]>,
	);
	private readonly _group = computed(() => this._injector.get(BRN_CHECKBOX_GROUP));
	private readonly _program = brnProgram<
		BrnCheckboxGroupState<BrnCheckboxMemberRef, Event>,
		BrnCheckboxGroupMessage,
		BrnCheckboxGroupCommand<BrnCheckboxMemberRef, Event>,
		null
	>({
		initial: brnInitialCheckboxGroupState(),
		update: (state, event) => ({
			...nextBrnCheckboxGroupState(state, event, {
				value: untracked(() => this._control().value()),
				allValues: untracked(() => this._group().allValues()) ?? NO_VALUES,
				disabled: untracked(() => this._control().disabled()),
				facts: (member) => untracked(() => factsOf(member)),
			}),
			result: null,
		}),
		run: (command) => {
			this._run(command);
		},
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._program.send({ type: 'destroyed' }));

	public readonly governance = computed(() => BRN_FORM_CONTROL_OWN);
	public readonly state = this._program.state;
	public readonly members = computed(() => brnCheckboxGroupMembers(this.state()).map(factsOf));

	public send(event: BrnCheckboxGroupMessage): void {
		this._program.send(event);
	}

	public memberInputs(): readonly BrnFormControlMemberInput[] {
		return brnCheckboxGroupMembers(untracked(this.state)).flatMap((member) => member.memberInput() ?? []);
	}

	public formValue(form: HTMLFormElement): readonly string[] {
		const submitted = brnCheckboxGroupMembers(untracked(this.state)).flatMap((member) => {
			const [value, entry] = [untracked(member.groupValue), member.memberInput()];
			return value !== null && entry !== null && brnFieldEligible(entry.input, form) ? [value] : [];
		});
		return untracked(() => this._control().value()).filter((value) => submitted.includes(value));
	}

	public focusTarget(form: HTMLFormElement | null): HTMLElement | null {
		return brnFormControlMemberTarget(this.memberInputs(), form);
	}

	public propose(
		_value: readonly string[],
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

	public disabledChanged(disabled: boolean): void {
		this._program.send({ type: 'disabled-changed', disabled });
	}

	private _run(command: BrnCheckboxGroupCommand<BrnCheckboxMemberRef, Event>): void {
		switch (command.type) {
			case 'propose-change': {
				untracked(() => this._control()).propose(command.value, 'none', command.cause, (outcome) => {
					try {
						command.settle(outcome);
					} finally {
						this._program.send({ type: 'change-settled', id: command.id, outcome });
					}
				});
				return;
			}
			case 'refuse-member': {
				command.settle('refused');
				return;
			}
			case 'await-render': {
				afterNextRender(
					() => {
						this._program.send({ type: 'change-rendered', id: command.id });
					},
					{ injector: this._injector },
				);
				return;
			}
			case 'notify-members-disabled': {
				for (const member of command.members) member.groupDisabledChanged(command.disabled);
				return;
			}
			case 'notify-members': {
				for (const member of command.members) member.displayChanged();
				return;
			}
			case 'report-focus-lost': {
				untracked(this._control).focusLost();
				return;
			}
		}
	}
}

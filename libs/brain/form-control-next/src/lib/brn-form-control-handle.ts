import {
	type BrnFieldControlHandle,
	brnFieldRepresentativeEntry,
	type BrnFieldValidatableEntry,
} from '@spartan-ng/brain/field-next';
import {
	brnFormControlFocusTarget,
	brnFormControlFormOf,
	brnFormControlHostEntries,
	brnFormControlMemberEntries,
	brnFormControlMemberTarget,
} from './brn-form-control-field';
import type { BrnFormControlMembers } from './brn-form-control-token';

export interface BrnFormControlHandleSource {
	readonly host: HTMLElement;
	form(): HTMLFormElement | null;
	members(): BrnFormControlMembers | null;
	value(): unknown;
	filled(): boolean;
}

function entriesOf(source: BrnFormControlHandleSource): readonly BrnFieldValidatableEntry[] {
	const members = source.members();
	return members === null
		? brnFormControlHostEntries(source.host)
		: brnFormControlMemberEntries(members.memberInputs());
}

function eligibilityForm(source: BrnFormControlHandleSource): HTMLFormElement | null {
	return brnFormControlFormOf(source.host, source.members() === null ? null : source.form());
}

export function brnFormControlHandle(source: BrnFormControlHandleSource): BrnFieldControlHandle {
	return {
		focusTarget: () => {
			const members = source.members();
			if (members === null) return brnFormControlFocusTarget(source.host);
			return brnFormControlMemberTarget(members.memberInputs(), eligibilityForm(source));
		},
		validatable: () => brnFieldRepresentativeEntry(entriesOf(source), eligibilityForm(source)),
		validatables: () => entriesOf(source),
		value: () => source.value(),
		formValue: () => {
			const [members, form] = [source.members(), source.form()];
			return members === null || form === null ? source.value() : members.formValue(form);
		},
		filled: () => source.filled(),
	};
}

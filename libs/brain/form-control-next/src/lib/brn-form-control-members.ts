import { Injectable, Injector, type Provider, inject, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_MEMBERS,
	type BrnFormControlMembers,
	type BrnFormControlRef,
} from './brn-form-control-token';
import {
	BRN_FORM_CONTROL_NO_MEMBER,
	type BrnFormControlInputOwner,
	type BrnFormControlMemberEvent,
	type BrnFormControlMemberState,
	type BrnHiddenInputShape,
	brnFormControlMemberInput,
	brnFormControlMemberShape,
	nextBrnFormControlMember,
} from './model/brn-form-control-member';

const MEMBER_KEY = 'member';

export interface BrnFormControlMembersConfig {
	formValue(): unknown;
	focusTarget(): HTMLElement | null;
}

@Injectable()
export class BrnFormControlMembersRegistry {
	private readonly _injector = inject(Injector);
	private readonly _program = brnProgram<
		BrnFormControlMemberState<HTMLInputElement>,
		BrnFormControlMemberEvent<HTMLInputElement>,
		never,
		null
	>({
		initial: BRN_FORM_CONTROL_NO_MEMBER,
		update: nextBrnFormControlMember,
		run: () => undefined,
	});

	public readonly state = this._program.state;

	public send(event: BrnFormControlMemberEvent<HTMLInputElement>): void {
		this._program.send(event);
	}

	public ownerOf(control: BrnFormControlRef<unknown>): BrnFormControlInputOwner {
		const own = this._injector.get(BRN_FORM_CONTROL, null, { self: true, optional: true });
		if (own === null) {
			throw new Error(
				'BrnFormControlMembersRegistry: the element that provides the members has no form control. ' +
					'A hidden input registers with the control on that same element. ' +
					'Fix: put `BrnFormControl` in the `hostDirectives` of the directive that calls `provideBrnFormControlMembers`.',
			);
		}
		return own === control ? 'own-control' : 'nested-control';
	}

	public input(): HTMLInputElement | null {
		return brnFormControlMemberInput(untracked(this._program.state));
	}

	public shape(input: HTMLInputElement): BrnHiddenInputShape {
		return brnFormControlMemberShape(this._program.state(), input);
	}
}

function brnFormControlMembers(config: BrnFormControlMembersConfig): BrnFormControlMembers {
	const registry = inject(BrnFormControlMembersRegistry);
	return {
		memberInputs: () => {
			const input = registry.input();
			return input === null ? [] : [{ key: MEMBER_KEY, input, target: config.focusTarget() }];
		},
		formValue: () => untracked(() => config.formValue()),
		focusTarget: () => config.focusTarget(),
	};
}

export function provideBrnFormControlMembers(config: () => BrnFormControlMembersConfig): Provider[] {
	return [
		BrnFormControlMembersRegistry,
		{ provide: BRN_FORM_CONTROL_MEMBERS, useFactory: () => brnFormControlMembers(config()) },
	];
}

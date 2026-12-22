import { computed, DestroyRef, inject, Injectable, Injector, untracked } from '@angular/core';
import {
	BRN_FORM_CONTROL,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	type BrnFormControlMemberInput,
	type BrnFormControlRef,
	type BrnFormControlSettle,
} from '@spartan-ng/brain/form-control-next';
import { brnCheckboxInput } from './brn-checkbox-dom';
import { BrnCheckboxGroupProgram } from './brn-checkbox-group-program';
import { BrnCheckboxProgram } from './brn-checkbox-program';
import { BRN_CHECKBOX, BRN_CHECKBOX_GROUP, type BrnCheckboxMemberRef } from './brn-checkbox-token';
import {
	brnCheckboxFilled,
	brnCheckboxGovernance,
	type BrnCheckboxGroupView,
	brnCheckboxMixed,
	brnCheckboxRole,
} from './model/brn-checkbox-views';

@Injectable()
export class BrnCheckboxMembership implements BrnFormControlGovernor<boolean>, BrnCheckboxMemberRef {
	private readonly _group = inject(BRN_CHECKBOX_GROUP, { optional: true });
	private readonly _groupProgram = inject(BrnCheckboxGroupProgram, { optional: true });
	private readonly _program = inject(BrnCheckboxProgram);
	private readonly _injector = inject(Injector);
	private readonly _root = computed(() => this._injector.get(BRN_CHECKBOX));
	private readonly _control = computed(() => this._injector.get(BRN_FORM_CONTROL) as BrnFormControlRef<boolean>);
	private readonly _view = computed<BrnCheckboxGroupView | null>(() => {
		const group = this._group;
		if (group === null) return null;
		const parent = group.parent();
		return { value: group.value(), parentChecked: parent.checked, parentMixed: parent.mixed, filled: group.filled() };
	});

	public readonly grouped = this._group !== null;
	public readonly groupValue = computed(() => this._root().groupValue());
	public readonly role = computed(() =>
		brnCheckboxRole({
			grouped: this.grouped,
			groupHasAllValues: (this._group?.allValues() ?? null) !== null,
			parent: this._root().parent(),
			value: this.groupValue(),
		}),
	);
	public readonly governance = computed(() => brnCheckboxGovernance(this.role(), this._view()));
	public readonly mixed = computed(() => brnCheckboxMixed(this.role(), this._view()));
	public readonly controls = computed(() => (this.role().kind === 'parent' ? (this._group?.controls() ?? null) : null));
	public readonly memberDisabled = computed(() => this._control().disabled());
	public readonly memberId = computed(() => this._control().controlId());

	constructor() {
		const group = this._groupProgram;
		if (group === null) return;
		inject(DestroyRef).onDestroy(() => {
			group.send({ type: 'member-removed', member: this });
		});
	}

	public memberInput(): BrnFormControlMemberInput | null {
		if (untracked(this.role).kind === 'parent') return null;
		const host = untracked(this._root).element;
		const input = brnCheckboxInput(host);
		if (input === null) return null;
		const key = untracked(this.memberId);
		return { key, input, target: host.ownerDocument.getElementById(key) };
	}

	public filled(checked: boolean): boolean {
		return brnCheckboxFilled(checked, this._view());
	}

	public displayChanged(): void {
		this._program.send({ type: 'display-changed' });
	}

	public groupDisabledChanged(disabled: boolean): void {
		untracked(this._control).governorDisabledChanged(disabled);
	}

	public joined(): void {
		this._groupProgram?.send({ type: 'member-added', member: this });
	}

	public valueChanged(): void {
		this._program.send({ type: 'display-changed' });
	}

	public formWritten(): undefined {
		return undefined;
	}

	public disabledChanged(disabled: boolean): void {
		this._program.send({ type: 'display-changed' });
		this._groupProgram?.send({ type: 'member-disabled-changed', member: this, disabled });
	}

	public focused(): void {
		this._groupProgram?.send({ type: 'member-focused', member: this });
	}

	public blurred(): void {
		this._groupProgram?.send({ type: 'member-blurred', member: this });
	}

	public propose(
		checked: boolean,
		_reason: BrnFormControlChangeReason,
		cause: Event,
		settle: BrnFormControlSettle,
	): void {
		const group = this._groupProgram;
		const role = untracked(this.role);
		if (group === null) {
			settle('refused');
			return;
		}
		switch (role.kind) {
			case 'standalone': {
				settle('refused');
				return;
			}
			case 'parent': {
				group.send({ type: 'parent-toggled', forced: untracked(this._root).forcedIndeterminate(), cause, settle });
				return;
			}
			case 'child': {
				group.send({ type: 'child-toggled', value: role.value, checked, cause, settle });
				return;
			}
		}
	}
}

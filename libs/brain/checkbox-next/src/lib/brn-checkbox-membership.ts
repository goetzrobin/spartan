import { computed, DestroyRef, inject, Injectable, Injector, untracked } from '@angular/core';
import { BRN_FORM_CONTROL, type BrnFormControlLink, type BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { BrnCheckboxGroupProgram } from './brn-checkbox-group-program';
import { BrnCheckboxProgram } from './brn-checkbox-program';
import { BRN_CHECKBOX, BRN_CHECKBOX_GROUP, type BrnCheckboxMemberRef } from './brn-checkbox-token';
import {
	brnCheckboxFilled,
	type BrnCheckboxGroupView,
	brnCheckboxHeld,
	brnCheckboxMixed,
	brnCheckboxRole,
} from './model/brn-checkbox-views';

@Injectable()
export class BrnCheckboxMembership implements BrnFormControlLink<boolean>, BrnCheckboxMemberRef {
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
	public readonly held = computed(() => brnCheckboxHeld(this.role(), this._view()));
	public readonly mixed = computed(() => brnCheckboxMixed(this.role(), this._view()));
	public readonly controls = computed(() => (this.role().kind === 'parent' ? (this._group?.controls() ?? null) : null));
	public readonly memberDisabled = computed(() => this._control().disabled());
	public readonly memberId = computed(() => this._control().controlId());

	constructor() {
		const group = this._groupProgram;
		if (group === null) return;
		group.send({ type: 'member-added', member: this });
		inject(DestroyRef).onDestroy(() => {
			group.send({ type: 'member-removed', member: this });
		});
	}

	public filled(checked: boolean): boolean {
		return brnCheckboxFilled(checked, this._view());
	}

	public displayChanged(): void {
		this._program.send({ type: 'display-changed' });
	}

	public groupDisabledChanged(disabled: boolean): void {
		untracked(this._control).upstreamDisabledChanged(disabled);
	}

	public joined(): void {
		const group = this._group;
		if (group !== null) this.groupDisabledChanged(untracked(group.disabled));
	}

	public valueChanged(): void {
		this._program.send({ type: 'display-changed' });
	}

	public disabledChanged(): void {
		this._program.send({ type: 'display-changed' });
	}

	public settled(checked: boolean, cause: Event | null): void {
		const role = this.role();
		switch (role.kind) {
			case 'standalone': {
				return;
			}
			case 'parent': {
				this._groupProgram?.send({ type: 'parent-toggled', cause });
				return;
			}
			case 'child': {
				this._groupProgram?.send({ type: 'child-toggled', value: role.value, checked, cause });
				return;
			}
		}
	}
}

import { computed, DestroyRef, inject, Injectable, Injector } from '@angular/core';
import {
	BRN_FORM_CONTROL,
	type BrnFormControlHeld,
	type BrnFormControlLink,
	type BrnFormControlRef,
} from '@spartan-ng/brain/form-control-next';
import { BRN_CHECKBOX, BRN_CHECKBOX_GROUP, type BrnCheckboxMemberRef } from './brn-checkbox-token';
import { brnCheckboxRole } from './model/brn-checkbox-views';

const OWN: BrnFormControlHeld<boolean> = { kind: 'own' };

@Injectable()
export class BrnCheckboxMembership implements BrnFormControlLink<boolean>, BrnCheckboxMemberRef {
	private readonly _group = inject(BRN_CHECKBOX_GROUP, { optional: true });
	private readonly _injector = inject(Injector);
	private readonly _root = computed(() => this._injector.get(BRN_CHECKBOX));
	private readonly _control = computed(() => this._injector.get(BRN_FORM_CONTROL) as BrnFormControlRef<boolean>);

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
	public readonly held = computed<BrnFormControlHeld<boolean>>(() => {
		const group = this._group;
		if (group === null) return OWN;
		switch (this.role()) {
			case 'standalone': {
				return OWN;
			}
			case 'parent': {
				return { kind: 'upstream', value: group.parent().checked };
			}
			case 'child': {
				const value = this.groupValue();
				return value === null ? OWN : { kind: 'upstream', value: group.value().includes(value) };
			}
		}
	});
	public readonly disabled = computed(() => this._group?.disabled() ?? false);
	public readonly mixed = computed(() => this.role() === 'parent' && (this._group?.parent().mixed ?? false));
	public readonly filled = computed(() => this._group?.filled() ?? null);
	public readonly controls = computed(() => (this.role() === 'parent' ? (this._group?.controls() ?? null) : null));
	public readonly memberDisabled = computed(() => this._control().disabled());
	public readonly memberId = computed(() => this._control().controlId());

	constructor() {
		const group = this._group;
		if (group === null) return;
		group.send({ type: 'member-added', member: this });
		inject(DestroyRef).onDestroy(() => {
			group.send({ type: 'member-removed', member: this });
		});
	}

	public settled(checked: boolean, cause: Event | null): void {
		const group = this._group;
		if (group === null) return;
		switch (this.role()) {
			case 'standalone': {
				return;
			}
			case 'parent': {
				group.send({ type: 'parent-toggled', cause });
				return;
			}
			case 'child': {
				const value = this.groupValue();
				if (value !== null) group.send({ type: 'child-toggled', value, checked, cause });
				return;
			}
		}
	}
}

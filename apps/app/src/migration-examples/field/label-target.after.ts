import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input } from '@angular/core';
import { BrnFieldBinding } from '@spartan-ng/brain/field-next';

let nextId = 0;

@Component({
	selector: 'spartan-stepper',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnFieldBinding],
	template: `
		<button type="button" [id]="labelableId()">Add one</button>
	`,
})
export class Stepper {
	private readonly _binding = inject(BrnFieldBinding);

	public readonly inputId = input(`spartan-stepper-${nextId++}`);
	public readonly labelableId = computed(() => `${this.inputId()}-button`);

	constructor() {
		const { labelable, source } = this._binding;
		effect(() => labelable?.send({ type: 'control-id-registered', source, id: this.labelableId() }));
		inject(DestroyRef).onDestroy(() => labelable?.send({ type: 'control-id-unregistered', source }));
	}
}

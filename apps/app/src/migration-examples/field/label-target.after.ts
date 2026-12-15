import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { BrnFieldBinding } from '@spartan-ng/brain/field-next';

let nextId = 0;

@Component({
	selector: 'spartan-stepper',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnFieldBinding],
	template: `
		<button type="button" [id]="_buttonId()">Add one</button>
	`,
})
export class Stepper {
	private readonly _binding = inject(BrnFieldBinding);

	public readonly inputId = input(`spartan-stepper-${nextId++}`);
	protected readonly _buttonId = computed(() => `${this.inputId()}-button`);

	constructor() {
		const { labelable, source } = this._binding;
		effect((onCleanup) => {
			labelable?.send({ type: 'control-id-registered', source, id: this._buttonId() });
			onCleanup(() => labelable?.send({ type: 'control-id-unregistered', source }));
		});
	}
}

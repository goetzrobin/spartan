import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BrnFieldControl, type BrnLabelable, provideBrnLabelable } from '@spartan-ng/brain/field';

let nextId = 0;

@Component({
	selector: 'spartan-stepper',
	providers: [provideBrnLabelable(Stepper)],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnFieldControl],
	template: `
		<button type="button" [id]="labelableId()">Add one</button>
	`,
})
export class Stepper implements BrnLabelable {
	public readonly inputId = input(`spartan-stepper-${nextId++}`);
	public readonly labelableId = computed(() => `${this.inputId()}-button`);
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnFormControlInput } from '@spartan-ng/brain/form-control-next';
import { BrnDatePickerStore } from './brn-date-picker-store';

@Component({
	selector: 'brn-date-picker-inputs',
	imports: [BrnFormControlInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		<input brnFormControlInput type="hidden" [attr.value]="_store.submission()" />
	`,
})
export class BrnDatePickerInputs {
	protected readonly _store = inject(BrnDatePickerStore);
}

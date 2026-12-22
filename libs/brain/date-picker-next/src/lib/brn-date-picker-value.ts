import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { BrnDatePickerStore } from './brn-date-picker-store';

@Component({
	selector: 'brn-date-picker-value',
	exportAs: 'brnDatePickerValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '{{ _store.placeholder() ? placeholder() : _store.displayText() }}',
})
export class BrnDatePickerValue {
	public readonly placeholder = input<string>('');

	protected readonly _store = inject(BrnDatePickerStore);
}

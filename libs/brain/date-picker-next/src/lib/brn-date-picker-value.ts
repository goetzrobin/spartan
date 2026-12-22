import { ChangeDetectionStrategy, Component, inject, input, type OnDestroy } from '@angular/core';
import { BrnIds } from '@spartan-ng/brain/core';
import { BrnDatePickerStore } from './brn-date-picker-store';

@Component({
	selector: 'brn-date-picker-value',
	exportAs: 'brnDatePickerValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[id]': 'valueId' },
	template: '{{ _store.placeholder() ? placeholder() : _store.displayText() }}',
})
export class BrnDatePickerValue implements OnDestroy {
	public readonly placeholder = input<string>('');

	public readonly valueId = inject(BrnIds).next('brn-date-picker-value-');
	protected readonly _store = inject(BrnDatePickerStore);
	private readonly _unregister = this._store.attach({ kind: 'value', item: this.valueId });

	ngOnDestroy(): void {
		this._unregister();
	}
}

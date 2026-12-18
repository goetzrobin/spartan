import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { brnSelectValueLabel, brnSelectValueLabels } from './brn-select-labels';
import { BRN_SELECT_OPTIONS } from './brn-select-options';
import { BrnSelectStore } from './brn-select-store';

@Component({
	selector: 'brn-select-value,[brnSelectValue]',
	exportAs: 'brnSelectValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[attr.data-placeholder]': '_select.placeholder() ? "" : null',
	},
	template: '{{ text() }}',
})
export class BrnSelectValue {
	public readonly placeholder = input<string | undefined>(undefined);

	protected readonly _select = inject(BrnSelectStore);
	private readonly _options = inject(BRN_SELECT_OPTIONS);

	public readonly text = computed(() => {
		const placeholder = this.placeholder();
		const value = this._select.control.value();
		if (this._select.placeholder() && placeholder !== undefined) {
			const nullLabel = brnSelectValueLabel(null, this._options.items(), undefined);
			return value === null && nullLabel !== '' ? nullLabel : placeholder;
		}
		if (this._select.multiple()) {
			return brnSelectValueLabels(
				this._select.selectedValues(),
				this._options.items(),
				this._options.itemToStringLabel(),
			);
		}
		return brnSelectValueLabel(value, this._options.items(), this._options.itemToStringLabel());
	});
}

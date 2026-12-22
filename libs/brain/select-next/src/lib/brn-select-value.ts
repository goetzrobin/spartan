import {
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	type OnDestroy,
	type OnInit,
	computed,
	inject,
	input,
} from '@angular/core';
import { brnSelectMeasuredPart } from './brn-select-align-dom';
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
	template: '<ng-content>{{ text() }}</ng-content>',
})
export class BrnSelectValue implements OnInit, OnDestroy {
	public readonly placeholder = input<string | undefined>(undefined);

	protected readonly _select = inject(BrnSelectStore);
	private readonly _part = brnSelectMeasuredPart(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
	private readonly _options = inject(BRN_SELECT_OPTIONS);

	public readonly value = computed<unknown>(() =>
		this._select.multiple() ? this._select.selectedValues() : this._select.control.value(),
	);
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

	ngOnInit(): void {
		this._select.send({ type: 'value-part-added', part: this._part });
	}

	ngOnDestroy(): void {
		this._select.send({ type: 'value-part-removed', part: this._part });
	}
}

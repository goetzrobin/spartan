import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnComboboxValueBase } from '@spartan-ng/brain/combobox-next';

@Component({
	selector: 'hlm-combobox-value,[hlmComboboxValue]',
	exportAs: 'hlmComboboxValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnComboboxValueBase, inputs: ['placeholder'] }],
	host: { 'data-slot': 'combobox-value' },
	template: '<ng-content>{{ text() }}</ng-content>',
})
export class HlmComboboxValue {
	private readonly _base = inject(BrnComboboxValueBase, { self: true });
	public readonly value = this._base.value;
	public readonly text = this._base.text;
}

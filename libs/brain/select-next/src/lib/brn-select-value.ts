import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnSelectValueBase } from './brn-select-value-base';

@Component({
	selector: 'brn-select-value,[brnSelectValue]',
	exportAs: 'brnSelectValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnSelectValueBase, inputs: ['placeholder'] }],
	template: '<ng-content>{{ text() }}</ng-content>',
})
export class BrnSelectValue {
	private readonly _base = inject(BrnSelectValueBase, { self: true });
	public readonly value = this._base.value;
	public readonly text = this._base.text;
}

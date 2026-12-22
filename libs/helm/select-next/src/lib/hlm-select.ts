import { Directive, inject } from '@angular/core';
import { BrnSelect } from '@spartan-ng/brain/select-next';
import { provideHlmSelectConfigLayer } from './hlm-select.token';

@Directive({
	selector: '[hlmSelect],hlm-select',
	exportAs: 'hlmSelect',
	providers: [provideHlmSelectConfigLayer()],
	hostDirectives: [
		{
			directive: BrnSelect,
			inputs: [
				'id',
				'autoComplete',
				'forceInvalid',
				'hiddenInputFocusable',
				'multiple',
				'highlightItemOnHover',
				'alignItemWithTrigger',
				'isItemEqualToValue',
				'itemToStringLabel',
				'itemToStringValue',
				'items',
				'itemsMounted',
			],
			outputs: ['itemHighlighted'],
		},
	],
})
export class HlmSelect {
	public readonly select = inject(BrnSelect, { self: true });
}

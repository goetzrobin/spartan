import { Directive, input, numberAttribute } from '@angular/core';

@Directive({
	selector: '[brnCommandLoading]',
	exportAs: 'brnCommandLoading',
	host: {
		role: 'progressbar',
		'aria-valuemin': '0',
		'aria-valuemax': '100',
		'[attr.aria-valuenow]': 'progress()',
		'[attr.aria-label]': 'label()',
	},
})
export class BrnCommandLoading {
	public readonly progress = input<number | undefined, unknown>(undefined, {
		transform: (value: unknown) => (value === undefined || value === null ? undefined : numberAttribute(value)),
	});
	public readonly label = input<string>('Loading...');
}

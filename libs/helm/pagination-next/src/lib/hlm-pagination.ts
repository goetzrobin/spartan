import { Directive, input } from '@angular/core';
import { BrnPagination } from '@spartan-ng/brain/pagination-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmPagination],hlm-pagination',
	exportAs: 'hlmPagination',
	hostDirectives: [
		{
			directive: BrnPagination,
			inputs: ['pageCount'],
		},
	],
	host: {
		'data-slot': 'pagination',
		'[attr.aria-label]': 'ariaLabel()',
	},
})
export class HlmPagination {
	/** The accessible name of the navigation landmark. */
	public readonly ariaLabel = input<string>('pagination', { alias: 'aria-label' });

	constructor() {
		classes(() => 'spartan-pagination mx-auto flex w-full justify-center');
	}
}

import { Directive, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrnPaginationButton } from '@spartan-ng/brain/pagination-next';
import { buttonVariants, type ButtonVariants } from '@spartan-ng/helm/button';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmPaginationButton]',
	exportAs: 'hlmPaginationButton',
	hostDirectives: [
		{ directive: BrnPaginationButton, inputs: ['page'] },
		{
			directive: RouterLink,
			inputs: ['target', 'queryParams', 'fragment', 'queryParamsHandling', 'replaceUrl', 'routerLink: link'],
		},
	],
	host: {
		'data-slot': 'pagination-link',
		'[attr.data-active]': '_button.selected() ? "true" : null',
	},
})
export class HlmPaginationButton {
	protected readonly _button = inject(BrnPaginationButton, { host: true });

	/** The size of the button. */
	public readonly size = input<ButtonVariants['size']>('icon');
	/** The link that shows the page, when the page lives in the URL. */
	public readonly link = input<RouterLink['routerLink']>();

	constructor() {
		classes(() => [
			'spartan-pagination-link relative',
			buttonVariants({ variant: this._button.selected() ? 'outline' : 'ghost', size: this.size() }),
			this.link() === undefined && 'cursor-pointer',
		]);
	}
}

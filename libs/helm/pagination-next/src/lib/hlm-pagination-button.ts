import { Directive, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrnPaginationButton } from '@spartan-ng/brain/pagination-next';
import { buttonVariants, type ButtonVariants } from '@spartan-ng/helm/button';
import { classes } from '@spartan-ng/helm/utils';

function pageButtonClasses(selected: boolean, size: ButtonVariants['size'], link: boolean): string[] {
	return [
		'spartan-pagination-link relative',
		buttonVariants({ variant: selected ? 'outline' : 'ghost', size }),
		link ? '' : 'cursor-pointer',
	];
}

/** A page of the enclosing pagination, on a button or any host other than a link. */
@Directive({
	selector: '[hlmPaginationButton]:not(a)',
	exportAs: 'hlmPaginationButton',
	hostDirectives: [{ directive: BrnPaginationButton, inputs: ['page'] }],
	host: {
		'data-slot': 'pagination-link',
		'[attr.data-active]': '_button.selected() ? "true" : null',
	},
})
export class HlmPaginationButton {
	protected readonly _button = inject(BrnPaginationButton, { host: true });

	/** The size of the button. */
	public readonly size = input<ButtonVariants['size']>('icon');

	constructor() {
		classes(() => pageButtonClasses(this._button.selected(), this.size(), false));
	}
}

/** A page of the enclosing pagination on a link, with an optional router link to the page. */
@Directive({
	selector: 'a[hlmPaginationButton]',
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
export class HlmPaginationLinkButton {
	protected readonly _button = inject(BrnPaginationButton, { host: true });

	/** The size of the button. */
	public readonly size = input<ButtonVariants['size']>('icon');
	/** The link that shows the page, when the page lives in the URL. */
	public readonly link = input<RouterLink['routerLink']>();

	constructor() {
		classes(() => pageButtonClasses(this._button.selected(), this.size(), this.link() !== undefined));
	}
}

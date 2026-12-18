import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronsLeft } from '@ng-icons/lucide';
import { BRN_PAGINATION, brnPaginationControlDisabled, BrnPaginationFirst } from '@spartan-ng/brain/pagination-next';
import type { ButtonVariants } from '@spartan-ng/helm/button';
import { hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';
import { HlmPaginationLink } from './hlm-pagination-link';
import { injectHlmPaginationSettings } from './hlm-pagination.token';

@Component({
	selector: 'hlm-pagination-first',
	exportAs: 'hlmPaginationFirst',
	imports: [HlmPaginationLink, BrnPaginationFirst, NgIcon],
	providers: [provideIcons({ lucideChevronsLeft })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (link() === undefined) {
			<button
				type="button"
				hlmPaginationLink
				brnPaginationFirst
				[class]="_computedClass()"
				[size]="_size()"
				[disabled]="disabled()"
				[attr.aria-label]="settings.firstAriaLabel()"
			>
				<ng-icon name="lucideChevronsLeft" class="spartan-rtl-flip" />
				<span [class]="_labelClass()">{{ settings.firstLabel() }}</span>
			</button>
		} @else {
			<a
				hlmPaginationLink
				brnPaginationFirst
				[class]="_computedClass()"
				[link]="_link()"
				[queryParams]="queryParams()"
				[queryParamsHandling]="queryParamsHandling()"
				[size]="_size()"
				[disabled]="disabled()"
				[attr.aria-label]="settings.firstAriaLabel()"
			>
				<ng-icon name="lucideChevronsLeft" class="spartan-rtl-flip" />
				<span [class]="_labelClass()">{{ settings.firstLabel() }}</span>
			</a>
		}
	`,
})
export class HlmPaginationFirst {
	private readonly _pagination = inject(BRN_PAGINATION);

	public readonly userClass = input<ClassValue>('', { alias: 'class' });
	/** The link that shows the first page, when the page lives in the URL. */
	public readonly link = input<RouterLink['routerLink']>();
	/** The query parameters of the link. */
	public readonly queryParams = input<RouterLink['queryParams']>();
	/** How the link handles the current query parameters. */
	public readonly queryParamsHandling = input<RouterLink['queryParamsHandling']>();
	/** Disables this control on its own; it is also disabled at the start and with the pagination. */
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	/** The accessible name of the control. */
	public readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
	/** The visible text of the control. */
	public readonly text = input<string | undefined>(undefined);
	/** Whether the control shows only its icon. */
	public readonly iconOnly = input<boolean, unknown>(false, { transform: booleanAttribute });
	/** The label and the accessible name that apply: the input, or the config. */
	public readonly settings = injectHlmPaginationSettings({
		firstLabel: this.text,
		firstAriaLabel: this.ariaLabel,
	});

	protected readonly _labelClass = computed(() =>
		this.iconOnly() ? 'sr-only' : 'spartan-pagination-previous-text hidden sm:block',
	);
	protected readonly _size = computed<ButtonVariants['size']>(() => (this.iconOnly() ? 'icon' : 'default'));
	protected readonly _computedClass = computed(() =>
		hlm(!this.iconOnly() && 'spartan-pagination-previous', this.userClass()),
	);
	protected readonly _link = computed(() =>
		brnPaginationControlDisabled(this.disabled(), this._pagination.disabled(), this._pagination.firstPage())
			? undefined
			: this.link(),
	);
}
